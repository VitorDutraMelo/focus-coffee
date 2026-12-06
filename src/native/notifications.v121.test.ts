// V1.2.1 notification audit: scheduling, cancellation, pause/resume, quiet hours, task
// reminders, duplicates, denied permission and the order of syncs.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../domain/types';
import { DEFAULT_NOTIFY } from '../domain/timerModes';
import { MIN, onboarded, run, T0 } from '../test/helpers';

const ln = vi.hoisted(() => ({
  pending: [] as { id: number }[],
  granted: true,
  cancel: vi.fn<(o: { notifications: { id: number }[] }) => Promise<void>>(async () => undefined),
  schedule: vi.fn<(o: { notifications: { id: number; channelId: string; schedule: { at?: Date } }[] }) => Promise<void>>(async () => undefined),
}));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    getPending: async () => ({ notifications: ln.pending }),
    cancel: ln.cancel,
    schedule: ln.schedule,
    checkPermissions: async () => ({ display: ln.granted ? 'granted' : 'denied' }),
    requestPermissions: async () => ({ display: ln.granted ? 'granted' : 'denied' }),
    createChannel: async () => undefined,
  },
}));

import { IDS, idsToCancel, invalidateNotificationPlan, MAX_TASK_REMINDERS, planNotifications, scheduleTestNotification, syncNotifications, TASK_ID_BASE, taskReminderAt } from './notifications';

const DAY = 86_400_000;
const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const withNotify = (s: GameState, patch: Partial<GameState['settings']['notify']> = {}): GameState => ({
  ...s,
  settings: { ...s.settings, notifications: true, notify: { ...s.settings.notify, goal: false, ...patch } },
});
const focus = (s: GameState, now = T0) => run(s, { type: 'startTimer', id: 'f1', kind: 'focus', minutes: 25, taskId: null, now });
const addTask = (s: GameState, id: string, dueDate: string | null, dueTime: string | null, title = id) =>
  run(s, { type: 'addTask', id, input: { title, category: 'work', priority: 'medium', dueDate, dueTime }, now: T0 });

beforeEach(() => {
  ln.pending = [];
  ln.granted = true;
  ln.cancel.mockClear();
  ln.schedule.mockClear();
  invalidateNotificationPlan();
});

describe('timer alerts', () => {
  it('pausing removes the alert and resuming plans it again at the shifted end', () => {
    const s = withNotify(focus(onboarded()));
    expect(planNotifications(s, T0 + 5 * MIN, false).find((n) => n.id === IDS.timer)?.at?.getTime()).toBe(T0 + 25 * MIN);
    const paused = run(s, { type: 'pauseTimer', now: T0 + 5 * MIN });
    expect(planNotifications(paused, T0 + 8 * MIN, false)).toEqual([]);
    const resumed = run(paused, { type: 'resumeTimer', now: T0 + 15 * MIN });
    expect(planNotifications(resumed, T0 + 15 * MIN, false).find((n) => n.id === IDS.timer)?.at?.getTime()).toBe(T0 + 35 * MIN);
  });

  it('a cancelled session keeps no alert', () => {
    const s = withNotify(focus(onboarded()));
    const cancelled = run(s, { type: 'cancelTimer', now: T0 + 3 * MIN });
    expect(planNotifications(cancelled, T0 + 3 * MIN, false)).toEqual([]);
  });

  it('nothing is planned for a timer that already ended (reconciled on return instead)', () => {
    const s = withNotify(focus(onboarded()));
    expect(planNotifications(s, T0 + 26 * MIN, false).find((n) => n.id === IDS.timer)).toBeUndefined();
  });

  it('uses the channel without vibration when vibration is off', () => {
    const on = planNotifications(withNotify(focus(onboarded())), T0 + MIN, false);
    const off = planNotifications(withNotify(focus(onboarded()), { vibrate: false }), T0 + MIN, false);
    expect(on[0].channelId).toBe('timer');
    expect(off[0].channelId).toBe('timer-silent');
  });

  it('plans the break end of an automatic cycle with the break notification toggle', () => {
    let s = withNotify(onboarded());
    s = { ...s, settings: { ...s.settings, timer: { ...s.settings.timer, autoBreak: true, autoFocus: true, shortBreak: 5 } } };
    s = run(s, { type: 'startTimer', id: 'f1', kind: 'focus', minutes: 25, taskId: null, now: T0, mode: 'pomodoro' });
    const ids = planNotifications(s, T0 + MIN, false).map((n) => n.id);
    expect(ids).toEqual([IDS.timer, IDS.next]);
    // The next paid focus never starts unattended, so nothing is promised after the break.
    expect(planNotifications(withNotify(s, { break: false }), T0 + MIN, false).map((n) => n.id)).toEqual([IDS.timer]);
  });
});

describe('quiet hours', () => {
  it('silence the daily and goal reminders inside the window (across midnight), never timer alerts or task times', () => {
    const quiet = { enabled: true, start: '21:00', end: '08:00' };
    const tomorrow = iso(T0 + DAY);
    let s = withNotify(focus(addTask(onboarded(), 't1', tomorrow, '22:30')), { daily: '07:30', goal: true, quiet });
    const ids = planNotifications(s, T0 + MIN, false).map((n) => n.id);
    expect(ids).toContain(IDS.timer);
    expect(ids).not.toContain(IDS.daily);
    expect(ids.some((id) => id >= TASK_ID_BASE)).toBe(true);
    // 20:00 goal reminder is outside 21:00–08:00…
    expect(ids).toContain(IDS.goalToday);
    // …but inside 19:00–23:00.
    s = withNotify(s, { quiet: { enabled: true, start: '19:00', end: '23:00' }, daily: '07:30' });
    const ids2 = planNotifications(s, T0 + MIN, false).map((n) => n.id);
    expect(ids2).toContain(IDS.daily);
    expect(ids2).not.toContain(IDS.goalToday);
    expect(ids2).not.toContain(IDS.goalTomorrow);
  });

  it('do nothing while disabled', () => {
    const s = withNotify(onboarded(), { daily: '23:00', quiet: { enabled: false, start: '22:00', end: '08:00' } });
    expect(planNotifications(s, T0, true).map((n) => n.id)).toEqual([IDS.daily]);
  });
});

describe('task reminders', () => {
  it('fire at the task date and time, only for open tasks with a time in the future', () => {
    const tomorrow = iso(T0 + DAY);
    let s = onboarded();
    s = addTask(s, 'timed', tomorrow, '14:15', 'Send the report');
    s = addTask(s, 'dateOnly', tomorrow, null);
    s = addTask(s, 'past', iso(T0 - DAY), '10:00');
    s = addTask(s, 'done', tomorrow, '09:00');
    s = run(s, { type: 'toggleTask', id: 'done', now: T0 });
    const plan = planNotifications(withNotify(s), T0, true).filter((n) => n.id >= TASK_ID_BASE);
    expect(plan).toHaveLength(1);
    expect(plan[0].body).toBe('Send the report');
    const at = plan[0].at!;
    expect([at.getHours(), at.getMinutes(), iso(at.getTime())]).toEqual([14, 15, tomorrow]);
    expect(planNotifications(withNotify(s, { tasks: false }), T0, true).filter((n) => n.id >= TASK_ID_BASE)).toEqual([]);
  });

  it('keep a stable id per task and never repeat an id', () => {
    let s = onboarded();
    for (let i = 0; i < 40; i++) s = addTask(s, `t${i}`, iso(T0 + (1 + (i % 20)) * DAY), '09:00');
    const plan = planNotifications(withNotify(s), T0, true);
    const ids = plan.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(plan.filter((n) => n.id >= TASK_ID_BASE)).toHaveLength(MAX_TASK_REMINDERS);
    const again = planNotifications(withNotify(s), T0 + MIN, true).map((n) => n.id);
    expect(again).toEqual(ids);
  });

  it('a time without a date is never stored', () => {
    const s = addTask(onboarded(), 'x', null, '10:00');
    expect(s.tasks[0].dueTime).toBeNull();
    const dated = run(addTask(onboarded(), 'y', '2026-12-24', '25:99'));
    expect(dated.tasks[0].dueTime).toBeNull();
    const ok = addTask(onboarded(), 'z', '2026-12-24', '18:00');
    expect(taskReminderAt(ok.tasks[0])).toBe(new Date(2026, 11, 24, 18, 0).getTime());
    // Removing the date also removes the time.
    const cleared = run(ok, { type: 'updateTask', id: 'z', input: { dueDate: '' } });
    expect(cleared.tasks[0]).toMatchObject({ dueDate: null, dueTime: null });
  });
});

describe('syncing with Android', () => {
  it('cancels everything pending (stale task reminders included) before scheduling, but not the test alert', async () => {
    ln.pending = [{ id: 12345 }, { id: IDS.test }];
    await syncNotifications(withNotify(focus(onboarded(), Date.now())), false);
    const cancelled = ln.cancel.mock.calls[0][0].notifications.map((n) => n.id);
    expect(cancelled).toEqual(expect.arrayContaining([IDS.timer, IDS.next, IDS.daily, 12345]));
    expect(cancelled).not.toContain(IDS.test);
    expect(ln.schedule).toHaveBeenCalledTimes(1);
    expect(idsToCancel([IDS.timer])).not.toContain(IDS.test);
  });

  it('does not schedule twice for the same plan', async () => {
    const s = withNotify(focus(onboarded()));
    // Real time is used inside sync: a timer far in the future keeps the plan identical.
    const far = { ...s, activeTimer: { ...s.activeTimer!, startedAt: Date.now() + DAY } };
    expect(await syncNotifications(far, false)).toBe('scheduled');
    expect(await syncNotifications(far, false)).toBe('unchanged');
    expect(ln.schedule).toHaveBeenCalledTimes(1);
  });

  it('schedules nothing when permission is denied and retries on the next change', async () => {
    ln.granted = false;
    const s = withNotify(focus(onboarded(), Date.now()));
    expect(await syncNotifications(s, false)).toBe('denied');
    expect(ln.schedule).not.toHaveBeenCalled();
    ln.granted = true;
    expect(await syncNotifications(s, false)).toBe('scheduled');
  });

  it('runs syncs in order, so the latest state wins (cancel after start leaves no alert)', async () => {
    const running = withNotify(focus(onboarded(), Date.now()));
    const cancelled = run(running, { type: 'cancelTimer', now: Date.now() });
    const a = syncNotifications(running, false);
    const b = syncNotifications(cancelled, false);
    expect(await a).toBe('scheduled');
    expect(await b).toBe('nothing');
    const lastCancel = ln.cancel.mock.invocationCallOrder.at(-1)!;
    const lastSchedule = ln.schedule.mock.invocationCallOrder.at(-1)!;
    expect(lastCancel).toBeGreaterThan(lastSchedule);
  });

  it('the test notification asks for permission and reports a refusal', async () => {
    expect(await scheduleTestNotification('en-GB', true, 10)).toBe('scheduled');
    expect(ln.schedule.mock.calls[0][0].notifications[0]).toMatchObject({ id: IDS.test, channelId: 'timer' });
    ln.granted = false;
    expect(await scheduleTestNotification('en-GB', false, 10)).toBe('denied');
  });
});

describe('preferences', () => {
  it('new notification options default safely and old saved prefs are preserved', async () => {
    const { sanitizeNotifyPrefs } = await import('../domain/timerModes');
    const old = { session: false, break: true, daily: '07:00', goal: true } as never;
    expect(sanitizeNotifyPrefs(old)).toEqual({ ...DEFAULT_NOTIFY, session: false, daily: '07:00', goal: true });
    const junk = { quiet: { enabled: 'yes', start: '99:00', end: 3 }, vibrate: 0, tasks: 1 } as never;
    expect(sanitizeNotifyPrefs(junk).quiet).toEqual({ enabled: true, start: '22:00', end: '08:00' });
  });
});
