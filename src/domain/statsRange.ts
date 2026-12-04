// Statistics over time ranges. Pure functions over recorded sessions and tasks.
import { dailyGoalDays } from './goals';
import { addDays, dayKey, keyToTs, weekKey } from './stats';
import type { GameState, SessionRecord, TaskCategory } from './types';

export type StatRange = 'today' | 'week' | 'month' | 'total';

export function rangeBounds(range: StatRange, now: number, firstTs: number): { from: number; to: number } {
  const today = keyToTs(dayKey(now));
  const to = addDays(today, 1);
  if (range === 'today') return { from: today, to };
  if (range === 'week') return { from: keyToTs(weekKey(now)), to };
  if (range === 'month') {
    const d = new Date(now);
    return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to };
  }
  return { from: Math.min(keyToTs(dayKey(firstTs)), today), to };
}

const focusIn = (s: SessionRecord[], from: number, to: number) =>
  s.filter((x) => x.kind === 'focus' && x.status === 'completed' && x.endedAt >= from && x.endedAt < to);

export interface Summary {
  minutes: number;
  sessions: number;
  tasks: number;
  dailyAverage: number;
  goalDays: number;
  days: number;
}

export function summary(state: GameState, range: StatRange, now: number): Summary {
  const { from, to } = rangeBounds(range, now, state.profile.createdAt);
  const list = focusIn(state.sessions, from, to);
  const minutes = list.reduce((n, x) => n + x.minutes, 0);
  const days = Math.max(1, Math.round((Math.min(to, keyToTs(dayKey(now)) + 86_400_000) - from) / 86_400_000));
  const fromKey = dayKey(from);
  const toKey = dayKey(to - 1);
  return {
    minutes,
    sessions: list.length,
    tasks: state.tasks.filter((t) => t.done && t.completedAt !== null && t.completedAt >= from && t.completedAt < to).length,
    dailyAverage: Math.round(minutes / days),
    goalDays: dailyGoalDays(state.sessions, state.goals).filter((k) => k >= fromKey && k <= toKey).length,
    days,
  };
}

export interface Point {
  key: string;
  ts: number;
  value: number;
}

/** Focus minutes per day for `n` days ending today. */
export function dailySeries(sessions: SessionRecord[], now: number, n: number): Point[] {
  const out: Point[] = [];
  const by = new Map<string, number>();
  for (const s of focusIn(sessions, 0, Infinity)) by.set(dayKey(s.endedAt), (by.get(dayKey(s.endedAt)) ?? 0) + s.minutes);
  for (let i = n - 1; i >= 0; i--) {
    const ts = addDays(now, -i);
    const key = dayKey(ts);
    out.push({ key, ts, value: by.get(key) ?? 0 });
  }
  return out;
}

/** Focus minutes per calendar month for the last `n` months. */
export function monthlySeries(sessions: SessionRecord[], now: number, n: number): Point[] {
  const d = new Date(now);
  const out: Point[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime();
    const end = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
    out.push({ key: dayKey(start).slice(0, 7), ts: start, value: focusIn(sessions, start, end).reduce((m, x) => m + x.minutes, 0) });
  }
  return out;
}

/** Focus minutes by hour of the day (session minutes spread over the hours they covered). */
export function hourHistogram(sessions: SessionRecord[], from = 0, to = Infinity): number[] {
  const h = new Array<number>(24).fill(0);
  for (const s of focusIn(sessions, from, to)) {
    let t = s.endedAt - s.minutes * 60_000;
    let left = s.minutes;
    while (left > 0) {
      const d = new Date(t);
      const inHour = Math.min(left, 60 - d.getMinutes());
      h[d.getHours()] += inHour;
      left -= inHour;
      t += inHour * 60_000;
    }
  }
  return h;
}

export function mostProductiveHour(hist: number[]): number | null {
  const max = Math.max(...hist);
  return max > 0 ? hist.indexOf(max) : null;
}

export type CategoryKey = TaskCategory | 'none';

export function categoryTotals(sessions: SessionRecord[], from = 0, to = Infinity): Record<CategoryKey, number> {
  const out: Record<CategoryKey, number> = { work: 0, study: 0, personal: 0, none: 0 };
  for (const s of focusIn(sessions, from, to)) out[s.category ?? 'none'] += s.minutes;
  return out;
}
