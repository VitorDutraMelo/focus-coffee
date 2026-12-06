// Local notifications on Android (Capacitor). Nothing leaves the device: no push service.
// Timer alerts are scheduled only while the app is in the background (in the foreground the
// app itself shows a pop-up and plays the sound), and the whole plan is re-synced whenever
// the state or the app's visibility changes. Every sync first cancels everything this app
// has pending, so cancelled or paused sessions never keep an alert and nothing is scheduled
// twice. Android restores pending alerts after a reboot (the plugin's boot receiver); after
// a force stop Android drops them until the app is opened again.
import { LocalNotifications } from '@capacitor/local-notifications';
import { goalOn } from '../domain/goals';
import { dayKey, minutesByDay } from '../domain/stats';
import { endsAt } from '../domain/timer';
import { breakAfter, breakMinutes, inQuietHours, type QuietHours } from '../domain/timerModes';
import type { GameState, Task } from '../domain/types';
import { translate } from '../i18n';

export const IDS = { timer: 1, next: 2, daily: 100, goalToday: 200, goalTomorrow: 201, test: 900 } as const;
/** Task reminders use ids TASK_ID_BASE … TASK_ID_BASE + TASK_ID_SPAN - 1. */
export const TASK_ID_BASE = 10_000;
export const TASK_ID_SPAN = 90_000;
/** Android limits alarms per app: only the nearest task reminders are scheduled. */
export const MAX_TASK_REMINDERS = 24;
export const TASK_REMINDER_DAYS = 30;
export const GOAL_REMINDER_HOUR = 20;
const FIXED = [IDS.timer, IDS.next, IDS.daily, IDS.goalToday, IDS.goalTomorrow];

export type ChannelId = 'timer' | 'timer-silent' | 'reminders';

let channelsReady = false;
async function ensureChannels(): Promise<void> {
  if (channelsReady) return;
  channelsReady = true;
  try {
    // Android fixes a channel's vibration when it is created, so "vibration off" uses a second channel.
    await LocalNotifications.createChannel({ id: 'timer', name: 'Timer', description: 'Focus and break endings', importance: 5, visibility: 1, vibration: true });
    await LocalNotifications.createChannel({ id: 'timer-silent', name: 'Timer (no vibration)', description: 'Focus and break endings without vibration', importance: 5, visibility: 1, vibration: false });
    await LocalNotifications.createChannel({ id: 'reminders', name: 'Reminders', description: 'Daily, goal and task reminders', importance: 3, visibility: 1 });
  } catch {
    channelsReady = false;
  }
}

export async function nativePermission(): Promise<boolean> {
  try {
    return (await LocalNotifications.checkPermissions()).display === 'granted';
  } catch {
    return false;
  }
}

export async function requestNativePermission(): Promise<boolean> {
  try {
    return (await LocalNotifications.requestPermissions()).display === 'granted';
  } catch {
    return false;
  }
}

/** Android 12+: whether exact alarms are allowed (otherwise alerts may arrive a little late). */
export async function exactAlarmStatus(): Promise<'granted' | 'denied' | 'unknown'> {
  try {
    const r = await LocalNotifications.checkExactNotificationSetting();
    return r.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unknown';
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  try {
    await LocalNotifications.changeExactNotificationSetting();
  } catch {
    /* not available on this Android version */
  }
}

export interface Planned {
  id: number;
  title: string;
  body: string;
  at?: Date;
  on?: { hour: number; minute: number };
  channelId: ChannelId;
}

const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Local epoch ms of a task's date + time, or null when it has no time. */
export function taskReminderAt(task: Pick<Task, 'dueDate' | 'dueTime'>): number | null {
  if (!task.dueDate || !task.dueTime) return null;
  const [y, m, d] = task.dueDate.split('-').map(Number);
  const [hh, mm] = task.dueTime.split(':').map(Number);
  const at = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  return Number.isFinite(at) ? at : null;
}

/** Stable id per task (so a task keeps its id between syncs); collisions move to the next free id. */
function hashId(key: string, used: Set<number>): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  let id = TASK_ID_BASE + (h % TASK_ID_SPAN);
  while (used.has(id)) id = TASK_ID_BASE + ((id - TASK_ID_BASE + 1) % TASK_ID_SPAN);
  used.add(id);
  return id;
}

/** Non-essential reminders (daily, goal) are dropped inside quiet hours. */
const quietAt = (q: QuietHours, minuteOfDay: number) => inQuietHours(minuteOfDay, q);

/** Pure planning step (unit-tested): which notifications should exist right now. */
export function planNotifications(state: GameState, now: number, appActive: boolean): Planned[] {
  const s = state.settings;
  if (!s.notifications) return [];
  const L = s.locale;
  const n = s.notify;
  const timerChannel: ChannelId = n.vibrate ? 'timer' : 'timer-silent';
  const out: Planned[] = [];
  const t = state.activeTimer;
  // endsAt is null for a paused timer: pausing removes its alert, resuming plans it again.
  const end = t ? endsAt(t) : null;
  if (t && end && end > now && !appActive) {
    const wanted = t.kind === 'focus' ? n.session : n.break;
    if (wanted) out.push({ id: IDS.timer, channelId: timerChannel, at: new Date(end), title: translate(L, 'focus.notifyTitle'), body: translate(L, t.kind === 'focus' ? 'focus.notifyFocus' : 'focus.notifyBreak') });
    // With automatic breaks the break starts by itself at `end`: announce its end too.
    // A paid focus session never auto-starts unattended, so the chain stops there.
    if (t.kind === 'focus' && s.timer.autoBreak && n.break) {
      const kind = breakAfter(t.mode ?? 'classic', (t.cycle ?? 0) + 1, s.timer);
      out.push({ id: IDS.next, channelId: timerChannel, at: new Date(end + breakMinutes(kind, s.timer) * 60_000), title: translate(L, 'focus.notifyTitle'), body: translate(L, 'focus.notifyBreak') });
    }
  }
  if (n.daily) {
    const [hour, minute] = n.daily.split(':').map(Number);
    if (!quietAt(n.quiet, hour * 60 + minute)) {
      out.push({ id: IDS.daily, channelId: 'reminders', on: { hour, minute }, title: translate(L, 'notifications.dailyTitle'), body: translate(L, 'notifications.dailyBody') });
    }
  }
  if (n.goal) {
    const today = dayKey(now);
    const done = minutesByDay(state.sessions).get(today) ?? 0;
    for (const [offset, id] of [
      [0, IDS.goalToday],
      [1, IDS.goalTomorrow],
    ] as const) {
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      d.setHours(GOAL_REMINDER_HOUR, 0, 0, 0);
      if (d.getTime() <= now || quietAt(n.quiet, minuteOf(d))) continue;
      const goal = goalOn(state.goals, dayKey(d.getTime())).daily;
      if (offset === 0 && done >= goal) continue;
      out.push({ id, channelId: 'reminders', at: d, title: translate(L, 'notifications.goalTitle'), body: translate(L, 'notifications.goalBody', { n: goal }) });
    }
  }
  if (n.tasks) {
    // A task time is something the user set explicitly: quiet hours don't apply to it.
    const horizon = now + TASK_REMINDER_DAYS * 86_400_000;
    const due = state.tasks
      .filter((x) => !x.done)
      .map((x) => ({ task: x, at: taskReminderAt(x) }))
      .filter((x): x is { task: Task; at: number } => x.at !== null && x.at > now && x.at <= horizon)
      .sort((a, b) => a.at - b.at || a.task.id.localeCompare(b.task.id))
      .slice(0, MAX_TASK_REMINDERS);
    const used = new Set<number>();
    for (const { task, at } of due) {
      out.push({ id: hashId(task.id, used), channelId: 'reminders', at: new Date(at), title: translate(L, 'notifications.taskTitle'), body: task.title });
    }
  }
  return out;
}

/** Ids to cancel before scheduling: our fixed ids plus anything we still have pending
 *  (task reminders of deleted/finished tasks, alerts from a previous app process). The
 *  test notification is left alone so it can still arrive. */
export function idsToCancel(pendingIds: number[]): number[] {
  return [...new Set([...FIXED, ...pendingIds])].filter((id) => id !== IDS.test);
}

export type SyncResult = 'scheduled' | 'nothing' | 'denied' | 'unchanged' | 'error';

let last = '';
let lastResult: SyncResult = 'nothing';
export const lastSyncResult = () => lastResult;

// Syncs run one after another: an older plan can never be scheduled after a newer cancel.
let queue: Promise<unknown> = Promise.resolve();
export function syncNotifications(state: GameState, appActive: boolean): Promise<SyncResult> {
  const run = queue.then(() => syncNow(state, appActive));
  queue = run.catch(() => undefined);
  return run;
}

async function syncNow(state: GameState, appActive: boolean): Promise<SyncResult> {
  const plan = planNotifications(state, Date.now(), appActive);
  const sig = JSON.stringify(plan);
  if (sig === last) return 'unchanged';
  last = sig;
  try {
    const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] as { id: number }[] }));
    await LocalNotifications.cancel({ notifications: idsToCancel(pending.notifications.map((p) => p.id)).map((id) => ({ id })) });
    if (!plan.length) return (lastResult = 'nothing');
    if (!(await nativePermission())) {
      // Try again on the next change (e.g. after the user allows notifications in Android settings).
      last = '';
      return (lastResult = 'denied');
    }
    await ensureChannels();
    await LocalNotifications.schedule({
      notifications: plan.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        channelId: p.channelId,
        smallIcon: 'ic_stat_focus',
        schedule: p.on ? { on: p.on, allowWhileIdle: true } : { at: p.at, allowWhileIdle: true },
      })),
    });
    return (lastResult = 'scheduled');
  } catch {
    last = '';
    return (lastResult = 'error');
  }
}

/** Forces the next sync to rebuild the plan (e.g. after the app comes back to the foreground). */
export function invalidateNotificationPlan(): void {
  last = '';
}

/** Settings → "Test notification": one alert in a few seconds, on the timer channel. */
export async function scheduleTestNotification(locale: GameState['settings']['locale'], vibrateOn: boolean, delayMs = 5000): Promise<'scheduled' | 'denied' | 'error'> {
  try {
    let ok = await nativePermission();
    if (!ok) ok = await requestNativePermission();
    if (!ok) return 'denied';
    await ensureChannels();
    await LocalNotifications.cancel({ notifications: [{ id: IDS.test }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: IDS.test,
          title: translate(locale, 'notifications.testTitle'),
          body: translate(locale, 'notifications.testBody'),
          channelId: vibrateOn ? 'timer' : 'timer-silent',
          smallIcon: 'ic_stat_focus',
          schedule: { at: new Date(Date.now() + delayMs), allowWhileIdle: true },
        },
      ],
    });
    return 'scheduled';
  } catch {
    return 'error';
  }
}
