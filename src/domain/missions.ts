// Daily and weekly missions. Progress is computed only from activity the app recorded
// (completed focus sessions, tasks completed after being focused on) inside the mission's
// period, and each mission can be claimed exactly once (its key is stored).
import { dailyGoalDays } from './goals';
import { addDays, dayKey, keyToTs, weekKey } from './stats';
import type { GameState, SessionRecord } from './types';

export type MissionId =
  | 'd-session'
  | 'd-focus60'
  | 'd-sessions3'
  | 'd-taskFocus'
  | 'd-focus90'
  | 'd-dailyGoal'
  | 'w-sessions10'
  | 'w-hours5'
  | 'w-goal5'
  | 'w-categories'
  | 'w-tasks5';

export interface MissionDef {
  id: MissionId;
  period: 'day' | 'week';
  target: number;
  coins: number;
  xp: number;
  progress: (s: GameState, from: number, to: number) => number;
}

const inRange = (ts: number, from: number, to: number) => ts >= from && ts < to;
const focusIn = (sessions: SessionRecord[], from: number, to: number) =>
  sessions.filter((x) => x.kind === 'focus' && x.status === 'completed' && inRange(x.endedAt, from, to));
/** Tasks completed in the period that received real focus time (no create/complete farming). */
const focusedTasksDone = (s: GameState, from: number, to: number) =>
  s.tasks.filter((t) => t.done && t.completedAt !== null && inRange(t.completedAt, from, to) && t.focusMinutes > 0).length;

export const MISSIONS: MissionDef[] = [
  { id: 'd-session', period: 'day', target: 1, coins: 10, xp: 10, progress: (s, a, b) => focusIn(s.sessions, a, b).length },
  { id: 'd-focus60', period: 'day', target: 60, coins: 20, xp: 20, progress: (s, a, b) => focusIn(s.sessions, a, b).reduce((n, x) => n + x.minutes, 0) },
  { id: 'd-sessions3', period: 'day', target: 3, coins: 25, xp: 25, progress: (s, a, b) => focusIn(s.sessions, a, b).length },
  { id: 'd-taskFocus', period: 'day', target: 1, coins: 15, xp: 15, progress: focusedTasksDone },
  { id: 'd-focus90', period: 'day', target: 90, coins: 30, xp: 30, progress: (s, a, b) => focusIn(s.sessions, a, b).reduce((n, x) => n + x.minutes, 0) },
  {
    id: 'd-dailyGoal',
    period: 'day',
    target: 1,
    coins: 20,
    xp: 20,
    progress: (s, a) => (dailyGoalDays(s.sessions, s.goals).includes(dayKey(a)) ? 1 : 0),
  },
  { id: 'w-sessions10', period: 'week', target: 10, coins: 80, xp: 80, progress: (s, a, b) => focusIn(s.sessions, a, b).length },
  { id: 'w-hours5', period: 'week', target: 300, coins: 100, xp: 100, progress: (s, a, b) => focusIn(s.sessions, a, b).reduce((n, x) => n + x.minutes, 0) },
  {
    id: 'w-goal5',
    period: 'week',
    target: 5,
    coins: 120,
    xp: 120,
    progress: (s, a, b) => dailyGoalDays(s.sessions, s.goals).filter((k) => inRange(keyToTs(k), a, b)).length,
  },
  {
    id: 'w-categories',
    period: 'week',
    target: 3,
    coins: 60,
    xp: 60,
    progress: (s, a, b) => {
      const cats = new Set<string>();
      for (const x of focusIn(s.sessions, a, b)) {
        const cat = x.category ?? s.tasks.find((t) => t.id === x.taskId)?.category;
        if (cat) cats.add(cat);
      }
      return cats.size;
    },
  },
  { id: 'w-tasks5', period: 'week', target: 5, coins: 60, xp: 60, progress: focusedTasksDone },
];

const BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic pick of `n` ids for a period, so every device shows the same missions. */
function pick(ids: MissionId[], seed: string, n: number): MissionId[] {
  return [...ids].sort((x, y) => hash(seed + x) - hash(seed + y)).slice(0, n);
}

export interface ActiveMission {
  key: string;
  def: MissionDef;
  progress: number;
  done: boolean;
  claimed: boolean;
  endsAt: number;
}

export function periodBounds(period: 'day' | 'week', now: number): { from: number; to: number; key: string } {
  if (period === 'day') {
    const key = dayKey(now);
    const from = keyToTs(key);
    return { from, to: addDays(from, 1), key };
  }
  const key = weekKey(now);
  const from = keyToTs(key);
  return { from, to: addDays(from, 7), key };
}

export function activeMissions(state: GameState, now: number): ActiveMission[] {
  const day = periodBounds('day', now);
  const week = periodBounds('week', now);
  const dailyPool = MISSIONS.filter((m) => m.period === 'day' && m.id !== 'd-session').map((m) => m.id);
  const weeklyPool = MISSIONS.filter((m) => m.period === 'week').map((m) => m.id);
  const ids: [MissionId, typeof day][] = [
    ['d-session', day],
    ...pick(dailyPool, `d${day.key}`, 2).map((id) => [id, day] as [MissionId, typeof day]),
    ...pick(weeklyPool, `w${week.key}`, 3).map((id) => [id, week] as [MissionId, typeof day]),
  ];
  return ids.map(([id, p]) => {
    const def = BY_ID.get(id)!;
    const key = `${def.period === 'day' ? 'd' : 'w'}:${p.key}:${id}`;
    const progress = Math.min(def.target, def.progress(state, p.from, p.to));
    return { key, def, progress, done: progress >= def.target, claimed: !!state.missions[key], endsAt: p.to };
  });
}

/** Collectible mugs, earned in order by claiming weekly missions. */
export const COLLECTIBLES = ['mug-sunrise', 'mug-ocean', 'mug-forest', 'mug-berry', 'mug-night', 'mug-honey', 'mug-mint', 'mug-galaxy', 'mug-rose', 'mug-cocoa', 'mug-sky', 'mug-gold'] as const;

export function nextCollectible(owned: string[]): string | null {
  return COLLECTIBLES.find((c) => !owned.includes(c)) ?? null;
}
