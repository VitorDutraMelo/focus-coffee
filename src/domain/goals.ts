// Daily and weekly focus goals. Everything is derived from recorded sessions, so goals
// can't be "farmed": only real, completed focus time counts.
import { addDays, dayKey, keyToTs, minutesByDay, weekKey } from './stats';
import type { GameState, GoalSettings, SessionRecord } from './types';

export const DAILY_PRESETS = [25, 50, 60, 90, 120] as const;
export const GOAL_MIN = 5;
export const GOAL_MAX_DAILY = 600;
export const GOAL_MAX_WEEKLY = 4200;

export function defaultGoals(): GoalSettings {
  return { daily: 25, weekly: 150, restDays: [], history: [] };
}

export function isValidGoal(daily: number, weekly: number, restDays: number[]): boolean {
  return (
    Number.isInteger(daily) &&
    Number.isInteger(weekly) &&
    daily >= GOAL_MIN &&
    daily <= GOAL_MAX_DAILY &&
    weekly >= GOAL_MIN &&
    weekly <= GOAL_MAX_WEEKLY &&
    restDays.length <= 6 &&
    restDays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    new Set(restDays).size === restDays.length
  );
}

/** The goal values that applied on a given day. */
export function goalOn(goals: GoalSettings, day: string): { daily: number; weekly: number } {
  let pick = { daily: goals.daily, weekly: goals.weekly };
  const sorted = [...goals.history].sort((a, b) => a.from.localeCompare(b.from));
  if (sorted.length) pick = sorted[0];
  for (const h of sorted) if (h.from <= day) pick = h;
  return { daily: pick.daily, weekly: pick.weekly };
}

export function isRestDay(goals: GoalSettings, ts: number): boolean {
  return goals.restDays.includes(new Date(ts).getDay());
}

/** Days (keys) on which the daily goal was reached, oldest first. */
export function dailyGoalDays(sessions: SessionRecord[], goals: GoalSettings): string[] {
  const out: string[] = [];
  for (const [k, min] of [...minutesByDay(sessions)].sort(([a], [b]) => a.localeCompare(b))) {
    if (min >= goalOn(goals, k).daily) out.push(k);
  }
  return out;
}

export function minutesInWeek(sessions: SessionRecord[], ts: number): number {
  const wk = weekKey(ts);
  let total = 0;
  for (const [k, min] of minutesByDay(sessions)) if (weekKey(keyToTs(k)) === wk) total += min;
  return total;
}

/** Week keys (Mondays) in which the weekly goal was reached. */
export function weeklyGoalWeeks(sessions: SessionRecord[], goals: GoalSettings): string[] {
  const perWeek = new Map<string, number>();
  for (const [k, min] of minutesByDay(sessions)) {
    const w = weekKey(keyToTs(k));
    perWeek.set(w, (perWeek.get(w) ?? 0) + min);
  }
  return [...perWeek].filter(([w, min]) => min >= goalOn(goals, w).weekly).map(([w]) => w).sort();
}

export interface DayStatus {
  key: string;
  date: number;
  minutes: number;
  goal: number;
  met: boolean;
  rest: boolean;
}

/** Status of the last `n` days ending today (oldest first). */
export function recentDays(sessions: SessionRecord[], goals: GoalSettings, now: number, n: number): DayStatus[] {
  const by = minutesByDay(sessions);
  const out: DayStatus[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = addDays(now, -i);
    const key = dayKey(date);
    const minutes = by.get(key) ?? 0;
    const goal = goalOn(goals, key).daily;
    out.push({ key, date, minutes, goal, met: minutes >= goal, rest: isRestDay(goals, date) });
  }
  return out;
}

export interface Records {
  bestDayMinutes: number;
  bestDay: string | null;
  bestWeekMinutes: number;
  longestSession: number;
  mostSessionsInDay: number;
}

export function personalRecords(sessions: SessionRecord[]): Records {
  const by = minutesByDay(sessions);
  let bestDay: string | null = null;
  let bestDayMinutes = 0;
  for (const [k, m] of by) if (m > bestDayMinutes) [bestDay, bestDayMinutes] = [k, m];
  const weeks = new Map<string, number>();
  const counts = new Map<string, number>();
  let longestSession = 0;
  for (const s of sessions) {
    if (s.kind !== 'focus' || s.status !== 'completed') continue;
    const k = dayKey(s.endedAt);
    weeks.set(weekKey(s.endedAt), (weeks.get(weekKey(s.endedAt)) ?? 0) + s.minutes);
    counts.set(k, (counts.get(k) ?? 0) + 1);
    longestSession = Math.max(longestSession, s.minutes);
  }
  return {
    bestDayMinutes,
    bestDay,
    bestWeekMinutes: Math.max(0, ...weeks.values()),
    longestSession,
    mostSessionsInDay: Math.max(0, ...counts.values()),
  };
}

/** Celebrations to queue after a session: goal lines crossed by this session only. */
export function goalCelebrations(before: GameState, after: GameState, now: number) {
  const out: GameState['pendingCelebrations'] = [];
  const today = dayKey(now);
  const goal = goalOn(after.goals, today);
  const b = minutesByDay(before.sessions).get(today) ?? 0;
  const a = minutesByDay(after.sessions).get(today) ?? 0;
  if (b < goal.daily && a >= goal.daily) out.push({ type: 'dailyGoal', day: today });
  const wb = minutesInWeek(before.sessions, now);
  const wa = minutesInWeek(after.sessions, now);
  if (wb < goal.weekly && wa >= goal.weekly) out.push({ type: 'weeklyGoal', week: weekKey(now) });
  return out;
}
