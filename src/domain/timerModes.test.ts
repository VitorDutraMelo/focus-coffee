import { reduce } from './game';
import { AUTO_FOCUS_GRACE_MS, DEFAULT_TIMER, nextInCycle, sanitizeNotifyPrefs, sanitizeTimerPrefs } from './timerModes';
import { createTimer } from './timer';
import { MIN, onboarded, run, T0 } from '../test/helpers';
import type { GameState } from './types';

const withTimer = (s: GameState, patch: Partial<typeof DEFAULT_TIMER>): GameState => run(s, { type: 'updateSettings', patch: { timer: { ...s.settings.timer, ...patch } }, now: T0 });
const start = (s: GameState, minutes: number, mode: 'classic' | 'pomodoro' | 'deep' | 'custom' = 'pomodoro', kind: 'focus' | 'shortBreak' | 'longBreak' = 'focus') =>
  run(s, { type: 'startTimer', id: 'r', kind, minutes, taskId: null, mode, now: T0 });

describe('timer preferences', () => {
  it('clamps intervals and validates reminder times', () => {
    expect(sanitizeTimerPrefs({ shortBreak: 0, longBreak: 999, longEvery: 1, deepMinutes: 10, pomodoroFocus: 25.6 })).toMatchObject({ shortBreak: 1, longBreak: 60, longEvery: 2, deepMinutes: 45, pomodoroFocus: 26 });
    expect(sanitizeNotifyPrefs({ daily: '25:00' }).daily).toBeNull();
    expect(sanitizeNotifyPrefs({ daily: '08:30' }).daily).toBe('08:30');
    const s = run(onboarded(), { type: 'updateSettings', patch: { timer: { ...DEFAULT_TIMER, shortBreak: -4 } }, now: T0 });
    expect(s.settings.timer.shortBreak).toBe(1);
  });

  it('accepts configured breaks but still pays nothing for them', () => {
    let s = start(onboarded(), 7, 'classic', 'shortBreak');
    expect(s.activeTimer?.minutes).toBe(7);
    s = run(s, { type: 'tick', now: T0 + 7 * MIN });
    expect(s.wallet.balance).toBe(0);
    expect(reduce(onboarded(), { type: 'startTimer', id: 'x', kind: 'longBreak', minutes: 61, taskId: null, now: T0 }).error).toBe('invalidDuration');
  });

  it('records the mode on the session and remembers the last mode', () => {
    let s = start(onboarded(), 90, 'deep');
    s = run(s, { type: 'tick', now: T0 + 90 * MIN });
    expect(s.sessions[0]).toMatchObject({ mode: 'deep', minutes: 90, status: 'completed' });
    expect(s.settings.lastMode).toBe('deep');
  });
});

describe('automatic cycles', () => {
  it('pomodoro: short breaks, then a long break after N focus sessions', () => {
    const p = { ...DEFAULT_TIMER, autoBreak: true, longEvery: 2 };
    const f1 = { ...createTimer('a', 'focus', 25, 0), mode: 'pomodoro' as const, cycle: 0 };
    expect(nextInCycle(f1, p)).toEqual({ kind: 'shortBreak', minutes: 5, cycle: 1 });
    expect(nextInCycle({ ...f1, cycle: 1 }, p)).toEqual({ kind: 'longBreak', minutes: 15, cycle: 2 });
    expect(nextInCycle({ ...f1, kind: 'longBreak', cycle: 2 }, p)).toBeNull();
    expect(nextInCycle({ ...f1, kind: 'longBreak', cycle: 2, focusLength: 25 }, { ...p, autoFocus: true })).toEqual({ kind: 'focus', minutes: 25, cycle: 0 });
    expect(nextInCycle(f1, DEFAULT_TIMER)).toBeNull();
  });

  it('chains the break from the exact end time, even after the screen was locked', () => {
    let s = withTimer(onboarded(), { autoBreak: true });
    s = start(s, 25);
    // The phone was locked; the app only wakes 12 minutes after the session ended.
    s = run(s, { type: 'tick', now: T0 + 37 * MIN });
    expect(s.sessions).toHaveLength(2);
    expect(s.sessions[0]).toMatchObject({ kind: 'focus', endedAt: T0 + 25 * MIN, coins: 15 });
    expect(s.sessions[1]).toMatchObject({ kind: 'shortBreak', startedAt: T0 + 25 * MIN, endedAt: T0 + 30 * MIN });
    expect(s.activeTimer).toBeNull();
    expect(s.wallet.balance).toBe(15);
  });

  it('never auto-starts paid focus unattended', () => {
    let s = withTimer(onboarded(), { autoBreak: true, autoFocus: true });
    s = start(s, 25);
    s = run(s, { type: 'tick', now: T0 + 25 * MIN + 5 * 60_000 + AUTO_FOCUS_GRACE_MS + 1 });
    expect(s.activeTimer).toBeNull();
    expect(s.sessions.filter((x) => x.kind === 'focus')).toHaveLength(1);
  });

  it('auto-starts the next focus when the break ends while the app is open', () => {
    let s = withTimer(onboarded(), { autoBreak: true, autoFocus: true });
    s = start(s, 25);
    s = run(s, { type: 'tick', now: T0 + 25 * MIN + 1000 });
    expect(s.activeTimer).toMatchObject({ kind: 'shortBreak', id: 'r~1', startedAt: T0 + 25 * MIN });
    s = run(s, { type: 'tick', now: T0 + 30 * MIN + 1000 });
    expect(s.activeTimer).toMatchObject({ kind: 'focus', id: 'r~2', minutes: 25, startedAt: T0 + 30 * MIN, cycle: 1 });
  });

  it('a session is never paid twice, whatever the number of ticks or reloads', () => {
    let s = withTimer(onboarded(), { autoBreak: true });
    s = start(s, 25);
    for (let i = 0; i < 5; i++) s = run(s, { type: 'tick', now: T0 + 25 * MIN + i * 1000 });
    // Simulate a stale copy coming back with the finished timer still active.
    const stale = { ...s, activeTimer: { ...createTimer('r', 'focus' as const, 25, T0), mode: 'pomodoro' as const } };
    const again = run(stale, { type: 'tick', now: T0 + 40 * MIN });
    expect(again.transactions.filter((t) => t.refId === 'r')).toHaveLength(1);
    expect(again.wallet.balance).toBe(15);
  });

  it('pausing stops the clock and the cycle', () => {
    let s = withTimer(onboarded(), { autoBreak: true });
    s = start(s, 25);
    s = run(s, { type: 'pauseTimer', now: T0 + 10 * MIN }, { type: 'tick', now: T0 + 60 * MIN });
    expect(s.activeTimer?.pausedAt).toBe(T0 + 10 * MIN);
    s = run(s, { type: 'resumeTimer', now: T0 + 60 * MIN }, { type: 'tick', now: T0 + 75 * MIN });
    expect(s.sessions[0]).toMatchObject({ kind: 'focus', endedAt: T0 + 75 * MIN });
    expect(s.activeTimer?.kind).toBe('shortBreak');
  });
});
