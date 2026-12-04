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

/**
 * Current streak of consecutive local days with at least one completed focus session.
 * A streak is still "alive" today if yesterday had a session and today has none yet.
 */
export function currentStreak(sessions: SessionRecord[], now: number): number {
  const days = focusDays(sessions);
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive focus days ever recorded. */
export function longestStreak(sessions: SessionRecord[]): number {
  const keys = [...focusDays(sessions)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    if (prev) {
      const [y, m, d] = prev.split('-').map(Number);
      const next = dayKey(new Date(y, m - 1, d + 1).getTime());
      run = next === k ? run + 1 : 1;
    } else run = 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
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
