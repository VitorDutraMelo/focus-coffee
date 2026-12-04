import type { GameState, SessionRecord } from './types';

/** Local calendar date key (YYYY-MM-DD) for an epoch timestamp. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(ts: number, days: number): number {
  const d = new Date(ts);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function completedFocus(sessions: SessionRecord[]): SessionRecord[] {
  return sessions.filter((s) => s.kind === 'focus' && s.status === 'completed');
}

export function focusDays(sessions: SessionRecord[]): Set<string> {
  return new Set(completedFocus(sessions).map((s) => dayKey(s.endedAt)));
}

/** Local midnight of a YYYY-MM-DD key. */
export function keyToTs(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

const MAX_STREAK_SCAN = 3660;

/**
 * Current streak of consecutive local days with at least one completed focus session.
 * A streak is still "alive" today if yesterday had a session and today has none yet.
 * Rest days (weekday numbers, 0 = Sunday) without a session are skipped: they neither
 * break nor extend the streak.
 */
export function currentStreak(sessions: SessionRecord[], now: number, restDays: number[] = []): number {
  const days = focusDays(sessions);
  const rest = new Set(restDays);
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  for (let i = 0; i < MAX_STREAK_SCAN; i++) {
    if (days.has(dayKey(cursor))) streak++;
    else if (!rest.has(new Date(cursor).getDay())) break;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest run of focus days ever recorded (rest days bridge a run without counting). */
export function longestStreak(sessions: SessionRecord[], restDays: number[] = []): number {
  const keys = [...focusDays(sessions)].sort();
  if (keys.length === 0) return 0;
  const rest = new Set(restDays);
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    if (prev) {
      // Walk forward over rest days between the previous focus day and this one.
      let cursor = addDays(keyToTs(prev), 1);
      let bridged = true;
      for (let i = 0; i < MAX_STREAK_SCAN && dayKey(cursor) !== k; i++) {
        if (!rest.has(new Date(cursor).getDay())) {
          bridged = false;
          break;
        }
        cursor = addDays(cursor, 1);
      }
      run = bridged ? run + 1 : 1;
    } else run = 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

/** Monday 00:00 (local) of the week containing ts, as a day key. */
export function weekKey(ts: number): string {
  const d = new Date(ts);
  const back = (d.getDay() + 6) % 7;
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime());
}

/** Completed focus minutes per local day key. */
export function minutesByDay(sessions: SessionRecord[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of completedFocus(sessions)) {
    const k = dayKey(s.endedAt);
    m.set(k, (m.get(k) ?? 0) + s.minutes);
  }
  return m;
}

export function totalFocusMinutes(sessions: SessionRecord[]): number {
  return completedFocus(sessions).reduce((sum, s) => sum + s.minutes, 0);
}

export function sessionsOnDay(sessions: SessionRecord[], ts: number): number {
  const k = dayKey(ts);
  return completedFocus(sessions).filter((s) => dayKey(s.endedAt) === k).length;
}

export interface WeekDay {
  key: string;
  date: number;
  minutes: number;
}

/** Focus minutes for each of the last 7 local days, oldest first, ending today. */
export function weeklyMinutes(sessions: SessionRecord[], now: number): WeekDay[] {
  const byDay = new Map<string, number>();
  for (const s of completedFocus(sessions)) {
    const k = dayKey(s.endedAt);
    byDay.set(k, (byDay.get(k) ?? 0) + s.minutes);
  }
  const out: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(now, -i);
    const key = dayKey(date);
    out.push({ key, date, minutes: byDay.get(key) ?? 0 });
  }
  return out;
}

export function tasksCompleted(state: GameState): number {
  return state.tasks.filter((t) => t.done).length;
}
