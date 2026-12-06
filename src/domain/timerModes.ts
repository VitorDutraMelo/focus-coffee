// Timer modes and automatic focus/break cycles.
// Cycles are reconciled from timestamps: the next timer starts at the exact end time of
// the previous one, so a locked screen or a closed app never shifts the schedule.
// Paid focus is only auto-started while the user is around (see AUTO_FOCUS_GRACE_MS),
// so nobody earns coins from sessions that ran unattended.
import type { ActiveTimer, TimerKind, TimerMode } from './types';

export interface TimerPrefs {
  pomodoroFocus: number;
  shortBreak: number;
  longBreak: number;
  /** A long break after this many pomodoros. */
  longEvery: number;
  deepMinutes: number;
  /** Start the break automatically when a focus session ends. */
  autoBreak: boolean;
  /** Start the next focus automatically when a break ends (only if the app is open). */
  autoFocus: boolean;
}

export interface NotifyPrefs {
  session: boolean;
  break: boolean;
  /** Daily reminder time 'HH:MM' (null = off). */
  daily: string | null;
  /** Evening nudge when today's goal isn't met yet. */
  goal: boolean;
  /** V1.2.1: reminders for tasks that have a date and a time. */
  tasks: boolean;
  /** V1.2.1: vibration for in-app feedback and timer notifications. */
  vibrate: boolean;
  /** V1.2.1: quiet hours silence non-essential reminders (daily and goal), never timer alerts or task times. */
  quiet: QuietHours;
}

export interface QuietHours {
  enabled: boolean;
  /** 'HH:MM' local time. The window may cross midnight (22:00 → 08:00). */
  start: string;
  end: string;
}

export type ChimeId = 'bell' | 'soft' | 'bright';
export const CHIMES: ChimeId[] = ['bell', 'soft', 'bright'];

export const DEFAULT_TIMER: TimerPrefs = { pomodoroFocus: 25, shortBreak: 5, longBreak: 15, longEvery: 4, deepMinutes: 90, autoBreak: false, autoFocus: false };
export const DEFAULT_QUIET: QuietHours = { enabled: false, start: '22:00', end: '08:00' };
export const DEFAULT_NOTIFY: NotifyPrefs = { session: true, break: true, daily: null, goal: false, tasks: true, vibrate: true, quiet: { ...DEFAULT_QUIET } };

export const LIMITS = {
  focus: [5, 180],
  break: [1, 60],
  longEvery: [2, 8],
  deep: [45, 180],
} as const;

export const AUTO_FOCUS_GRACE_MS = 2 * 60_000;
export const MODES: TimerMode[] = ['classic', 'pomodoro', 'deep', 'custom'];

const clampInt = (v: unknown, [lo, hi]: readonly [number, number], fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

export function sanitizeTimerPrefs(p: Partial<TimerPrefs> | undefined): TimerPrefs {
  const x = { ...DEFAULT_TIMER, ...(p ?? {}) };
  return {
    pomodoroFocus: clampInt(x.pomodoroFocus, LIMITS.focus, 25),
    shortBreak: clampInt(x.shortBreak, LIMITS.break, 5),
    longBreak: clampInt(x.longBreak, LIMITS.break, 15),
    longEvery: clampInt(x.longEvery, LIMITS.longEvery, 4),
    deepMinutes: clampInt(x.deepMinutes, LIMITS.deep, 90),
    autoBreak: !!x.autoBreak,
    autoFocus: !!x.autoFocus,
  };
}

export function isValidTime(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function sanitizeNotifyPrefs(p: Partial<NotifyPrefs> | undefined): NotifyPrefs {
  const x = { ...DEFAULT_NOTIFY, ...(p ?? {}) };
  const q = { ...DEFAULT_QUIET, ...(x.quiet && typeof x.quiet === 'object' ? x.quiet : {}) };
  return {
    session: !!x.session,
    break: !!x.break,
    daily: isValidTime(x.daily) ? x.daily : null,
    goal: !!x.goal,
    tasks: !!x.tasks,
    vibrate: !!x.vibrate,
    quiet: {
      enabled: !!q.enabled,
      start: isValidTime(q.start) ? q.start : DEFAULT_QUIET.start,
      end: isValidTime(q.end) ? q.end : DEFAULT_QUIET.end,
    },
  };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** True when a local time of day (minutes since midnight) falls inside the quiet window. */
export function inQuietHours(minuteOfDay: number, q: QuietHours): boolean {
  if (!q.enabled) return false;
  const a = toMinutes(q.start);
  const b = toMinutes(q.end);
  if (a === b) return false;
  return a < b ? minuteOfDay >= a && minuteOfDay < b : minuteOfDay >= a || minuteOfDay < b;
}

/** Focus length for a mode (classic/custom use the length the user picked). */
export function focusMinutesFor(mode: TimerMode, prefs: TimerPrefs, picked: number): number {
  if (mode === 'pomodoro') return prefs.pomodoroFocus;
  if (mode === 'deep') return prefs.deepMinutes;
  return picked;
}

export function breakMinutes(kind: Exclude<TimerKind, 'focus'>, prefs: TimerPrefs): number {
  return kind === 'shortBreak' ? prefs.shortBreak : prefs.longBreak;
}

/** Which break follows focus number `cycle` (1-based) in a mode. */
export function breakAfter(mode: TimerMode, cycle: number, prefs: TimerPrefs): Exclude<TimerKind, 'focus'> {
  if (mode === 'deep') return 'longBreak';
  return cycle % prefs.longEvery === 0 ? 'longBreak' : 'shortBreak';
}

export interface NextStep {
  kind: TimerKind;
  minutes: number;
  cycle: number;
}

/** What should follow a finished timer, or null when the cycle stops here. */
export function nextInCycle(done: ActiveTimer, prefs: TimerPrefs): NextStep | null {
  const mode = done.mode ?? 'classic';
  if (done.kind === 'focus') {
    if (!prefs.autoBreak) return null;
    const cycle = (done.cycle ?? 0) + 1;
    const kind = breakAfter(mode, cycle, prefs);
    return { kind, minutes: breakMinutes(kind, prefs), cycle };
  }
  if (!prefs.autoFocus) return null;
  const cycle = done.kind === 'longBreak' ? 0 : (done.cycle ?? 0);
  return { kind: 'focus', minutes: done.focusLength ?? focusMinutesFor(mode, prefs, 25), cycle };
}
