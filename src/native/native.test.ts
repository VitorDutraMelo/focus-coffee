import { describe, expect, it, vi } from 'vitest';
import { handleBack, pushBackHandler } from '../lib/backStack';
import type { GameState } from '../domain/types';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import { GOAL_REMINDER_HOUR, IDS, planNotifications } from './notifications';

const withNotify = (s: GameState, patch: Partial<GameState['settings']['notify']> = {}): GameState => ({
  ...s,
  settings: { ...s.settings, notifications: true, notify: { ...s.settings.notify, ...patch } },
});

describe('Android back button stack', () => {
  it('closes the most recent dialog first and reports when nothing handled it', () => {
    const calls: string[] = [];
    const offA = pushBackHandler(() => calls.push('a'));
    const offB = pushBackHandler(() => calls.push('b'));
    expect(handleBack()).toBe(true);
    offB();
    expect(handleBack()).toBe(true);
    offA();
    expect(handleBack()).toBe(false);
    expect(calls).toEqual(['b', 'a']);
  });
  it('removing a handler twice is harmless', () => {
    const fn = vi.fn();
    const off = pushBackHandler(fn);
    off();
    off();
    expect(handleBack()).toBe(false);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('local notification planning', () => {
  it('plans nothing while notifications are off', () => {
    const s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 });
    expect(planNotifications(s, T0 + MIN, false)).toEqual([]);
  });

  it('schedules the end of a running session only while the app is in the background', () => {
    const s = withNotify(run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 }), { goal: false });
    expect(planNotifications(s, T0 + MIN, true).find((n) => n.id === IDS.timer)).toBeUndefined();
    const bg = planNotifications(s, T0 + MIN, false).find((n) => n.id === IDS.timer);
    expect(bg?.at?.getTime()).toBe(T0 + 25 * MIN);
    expect(bg?.body).toMatch(/session/i);
  });

  it('respects the per-type toggles and paused timers', () => {
    const s = withNotify(run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 }), { session: false, goal: false });
    expect(planNotifications(s, T0 + MIN, false)).toEqual([]);
    const paused = run(withNotify(s, { session: true }), { type: 'pauseTimer', now: T0 + MIN });
    expect(planNotifications(paused, T0 + 2 * MIN, false)).toEqual([]);
  });

  it('also announces the end of the automatic break that follows', () => {
    let s = withNotify(onboarded(), { goal: false });
    s = { ...s, settings: { ...s.settings, timer: { ...s.settings.timer, autoBreak: true, shortBreak: 5 } } };
    s = run(s, { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0, mode: 'pomodoro' });
    const next = planNotifications(s, T0 + MIN, false).find((n) => n.id === IDS.next);
    expect(next?.at?.getTime()).toBe(T0 + 30 * MIN);
  });

  it('repeats the daily reminder at the chosen time', () => {
    const s = withNotify(onboarded(), { daily: '08:30', goal: false });
    expect(planNotifications(s, T0, true)).toEqual([expect.objectContaining({ id: IDS.daily, on: { hour: 8, minute: 30 } })]);
  });

  it('reminds about the goal at 20:00 only when it is not met yet', () => {
    const s = withNotify(onboarded(), { goal: true });
    const plan = planNotifications(s, T0, true);
    expect(plan.map((n) => n.id)).toEqual([IDS.goalToday, IDS.goalTomorrow]);
    expect(plan[0].at?.getHours()).toBe(GOAL_REMINDER_HOUR);
    const met = withNotify(focusSession(onboarded(), 's1', 180, T0), { goal: true });
    expect(planNotifications(met, T0 + 181 * MIN, true).map((n) => n.id)).toEqual([IDS.goalTomorrow]);
    // After 20:00, today's reminder is gone.
    const late = new Date(T0);
    late.setHours(21);
    expect(planNotifications(s, late.getTime(), true).map((n) => n.id)).toEqual([IDS.goalTomorrow]);
  });

  it('uses the app language', () => {
    const s = withNotify({ ...onboarded(), settings: { ...onboarded().settings, locale: 'pt-BR' } }, { daily: '09:00', goal: false });
    expect(planNotifications(s, T0, true)[0].title).toMatch(/café/i);
  });
});
