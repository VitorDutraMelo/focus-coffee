import type { AchievementId, GameState } from './types';
import { completedFocus, currentStreak, tasksCompleted, totalFocusMinutes } from './stats';

export interface AchievementDef {
  id: AchievementId;
  /** Target value used for the progress bar. */
  target: number;
  progress: (s: GameState, now: number) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstCoffee', target: 1, progress: (s) => completedFocus(s.sessions).length },
  {
    id: 'productiveDay',
    target: 3,
    progress: (s) => {
      // Best single day ever, so the badge can be earned retroactively after an import.
      const perDay = new Map<string, number>();
      let best = 0;
      for (const x of completedFocus(s.sessions)) {
        const k = new Date(x.endedAt).toDateString();
        const v = (perDay.get(k) ?? 0) + 1;
        perDay.set(k, v);
        best = Math.max(best, v);
      }
      return best;
    },
  },
  { id: 'taskMaster', target: 10, progress: (s) => tasksCompleted(s) },
  { id: 'cozyUpgrade', target: 1, progress: (s) => s.transactions.filter((t) => t.reason === 'purchase').length },
  { id: 'onFire', target: 7, progress: (s, now) => Math.max(s.bestStreak, currentStreak(s.sessions, now)) },
  { id: 'coffeeLover', target: 10, progress: (s) => completedFocus(s.sessions).length },
  { id: 'deepFocus', target: 600, progress: (s) => totalFocusMinutes(s.sessions) },
  { id: 'coffeeMaster', target: 50, progress: (s) => completedFocus(s.sessions).length },
];

/** Returns a new state with any newly-earned achievements unlocked and queued for display. */
export function evaluateAchievements(state: GameState, now: number): GameState {
  const unlocked: AchievementId[] = [];
  for (const a of ACHIEVEMENTS) {
    if (state.achievements[a.id]) continue;
    if (a.progress(state, now) >= a.target) unlocked.push(a.id);
  }
  if (unlocked.length === 0) return state;
  const achievements = { ...state.achievements };
  for (const id of unlocked) achievements[id] = now;
  return {
    ...state,
    achievements,
    pendingAchievements: [...state.pendingAchievements, ...unlocked],
  };
}
