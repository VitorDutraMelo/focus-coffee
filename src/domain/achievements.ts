import type { AchievementId, GameState } from './types';
import { cafeStage } from './evolution';
import { dailyGoalDays, weeklyGoalWeeks } from './goals';
import { completedFocus, currentStreak, longestStreak, tasksCompleted, totalFocusMinutes } from './stats';
import { defaultPet } from './customize';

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
  { id: 'onFire', target: 7, progress: (s, now) => bestStreakOf(s, now) },
  { id: 'coffeeLover', target: 10, progress: (s) => completedFocus(s.sessions).length },
  { id: 'deepFocus', target: 600, progress: (s) => totalFocusMinutes(s.sessions) },
  { id: 'coffeeMaster', target: 50, progress: (s) => completedFocus(s.sessions).length },
  // V1.1
  { id: 'marathon', target: 90, progress: (s) => Math.max(0, ...completedFocus(s.sessions).map((x) => x.minutes)) },
  { id: 'fiftyHours', target: 3000, progress: (s) => totalFocusMinutes(s.sessions) },
  { id: 'goalGetter', target: 1, progress: (s) => dailyGoalDays(s.sessions, s.goals).length },
  { id: 'goalStreak', target: 10, progress: (s) => dailyGoalDays(s.sessions, s.goals).length },
  { id: 'weeklyWin', target: 1, progress: (s) => weeklyGoalWeeks(s.sessions, s.goals).length },
  { id: 'twoWeeks', target: 14, progress: (s, now) => bestStreakOf(s, now) },
  { id: 'monthStreak', target: 30, progress: (s, now) => bestStreakOf(s, now) },
  { id: 'cozyCorner', target: 2, progress: (s) => cafeStage(s) },
  { id: 'coffeeHouse', target: 3, progress: (s) => cafeStage(s) },
  { id: 'premiumCafe', target: 4, progress: (s) => cafeStage(s) },
  { id: 'dreamCoffee', target: 5, progress: (s) => cafeStage(s) },
  { id: 'collector', target: 25, progress: (s) => s.cafe.owned.length },
  { id: 'designer', target: 45, progress: (s) => s.cafe.owned.length },
  { id: 'stylist', target: 1, progress: (s) => (s.profile.style ? 1 : 0) },
  { id: 'catLover', target: 1, progress: (s) => (JSON.stringify(s.profile.pet) !== JSON.stringify(defaultPet()) ? 1 : 0) },
  { id: 'firstMission', target: 1, progress: (s) => Object.keys(s.missions).length },
  { id: 'missionPro', target: 25, progress: (s) => Object.keys(s.missions).length },
  { id: 'taskLegend', target: 50, progress: (s) => tasksCompleted(s) },
  { id: 'earlyBird', target: 1, progress: (s) => (completedFocus(s.sessions).some((x) => new Date(x.endedAt).getHours() < 9) ? 1 : 0) },
  { id: 'nightOwl', target: 1, progress: (s) => (completedFocus(s.sessions).some((x) => new Date(x.endedAt).getHours() >= 21) ? 1 : 0) },
  { id: 'bigSpender', target: 5000, progress: (s) => s.wallet.totalSpent },
];

function bestStreakOf(s: GameState, now: number): number {
  return Math.max(s.bestStreak, currentStreak(s.sessions, now, s.goals.restDays), longestStreak(s.sessions, s.goals.restDays));
}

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
