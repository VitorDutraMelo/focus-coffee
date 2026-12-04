// Local notifications on Android (Capacitor). Nothing leaves the device.
// Timer alerts are scheduled only while the app is in the background (in the foreground
// the app itself plays the chime), and are re-synced whenever the state changes.
import { LocalNotifications } from '@capacitor/local-notifications';
import { goalOn } from '../domain/goals';
import { dayKey, minutesByDay } from '../domain/stats';
import { endsAt } from '../domain/timer';
import { breakAfter, breakMinutes } from '../domain/timerModes';
import type { GameState } from '../domain/types';
import { translate } from '../i18n';

export const IDS = { timer: 1, next: 2, daily: 100, goalToday: 200, goalTomorrow: 201 } as const;
const ALL = Object.values(IDS).map((id) => ({ id }));
export const GOAL_REMINDER_HOUR = 20;

let channelsReady = false;
async function ensureChannels(): Promise<void> {
  if (channelsReady) return;
  channelsReady = true;
  try {
    await LocalNotifications.createChannel({ id: 'timer', name: 'Timer', description: 'Focus and break endings', importance: 5, visibility: 1, vibration: true });
    await LocalNotifications.createChannel({ id: 'reminders', name: 'Reminders', description: 'Daily and goal reminders', importance: 3, visibility: 1 });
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

interface Planned {
  id: number;
  title: string;
  body: string;
  at?: Date;
  on?: { hour: number; minute: number };
  channelId: 'timer' | 'reminders';
}

/** Pure planning step (unit-tested): which notifications should exist right now. */
export function planNotifications(state: GameState, now: number, appActive: boolean): Planned[] {
  const s = state.settings;
  if (!s.notifications) return [];
  const L = s.locale;
  const out: Planned[] = [];
  const t = state.activeTimer;
  const end = t ? endsAt(t) : null;
  if (t && end && end > now && !appActive) {
    const wanted = t.kind === 'focus' ? s.notify.session : s.notify.break;
    if (wanted) out.push({ id: IDS.timer, channelId: 'timer', at: new Date(end), title: translate(L, 'focus.notifyTitle'), body: translate(L, t.kind === 'focus' ? 'focus.notifyFocus' : 'focus.notifyBreak') });
    // With automatic breaks, also announce the end of the break that will follow.
    if (t.kind === 'focus' && s.timer.autoBreak && s.notify.break) {
      const kind = breakAfter(t.mode ?? 'classic', (t.cycle ?? 0) + 1, s.timer);
      out.push({ id: IDS.next, channelId: 'timer', at: new Date(end + breakMinutes(kind, s.timer) * 60_000), title: translate(L, 'focus.notifyTitle'), body: translate(L, 'focus.notifyBreak') });
    }
  }
  if (s.notify.daily) {
    const [hour, minute] = s.notify.daily.split(':').map(Number);
    out.push({ id: IDS.daily, channelId: 'reminders', on: { hour, minute }, title: translate(L, 'notifications.dailyTitle'), body: translate(L, 'notifications.dailyBody') });
  }
  if (s.notify.goal) {
    const today = dayKey(now);
    const done = minutesByDay(state.sessions).get(today) ?? 0;
    for (const [offset, id] of [
      [0, IDS.goalToday],
      [1, IDS.goalTomorrow],
    ] as const) {
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      d.setHours(GOAL_REMINDER_HOUR, 0, 0, 0);
      if (d.getTime() <= now) continue;
      const goal = goalOn(state.goals, dayKey(d.getTime())).daily;
      if (offset === 0 && done >= goal) continue;
      out.push({ id, channelId: 'reminders', at: d, title: translate(L, 'notifications.goalTitle'), body: translate(L, 'notifications.goalBody', { n: goal }) });
    }
  }
  return out;
}

let last = '';
export async function syncNotifications(state: GameState, appActive: boolean): Promise<void> {
  const plan = planNotifications(state, Date.now(), appActive);
  const sig = JSON.stringify(plan);
  if (sig === last) return;
  last = sig;
  try {
    await LocalNotifications.cancel({ notifications: ALL });
    if (!plan.length || !(await nativePermission())) return;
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
  } catch {
    last = '';
  }
}
