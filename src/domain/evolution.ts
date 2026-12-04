// Café evolution: five visual stages earned through real progress (XP level AND
// completed sessions), never through purchases. Items are never removed.
import { levelFromXp } from './economy';
import { completedFocus } from './stats';
import type { GameState } from './types';

export interface Stage {
  stage: number;
  key: 'firstCoffee' | 'cozyCorner' | 'coffeeHouse' | 'premiumCafe' | 'dreamCoffee';
  level: number;
  sessions: number;
}

export const STAGES: Stage[] = [
  { stage: 1, key: 'firstCoffee', level: 1, sessions: 0 },
  { stage: 2, key: 'cozyCorner', level: 3, sessions: 5 },
  { stage: 3, key: 'coffeeHouse', level: 6, sessions: 15 },
  { stage: 4, key: 'premiumCafe', level: 10, sessions: 35 },
  { stage: 5, key: 'dreamCoffee', level: 15, sessions: 70 },
];

export function stageFor(level: number, sessions: number): number {
  let s = 1;
  for (const st of STAGES) if (level >= st.level && sessions >= st.sessions) s = st.stage;
  return s;
}

export function cafeStage(state: GameState): number {
  return stageFor(levelFromXp(state.xp).level, completedFocus(state.sessions).length);
}

/** Progress towards the next stage (null at the top stage). */
export function nextStage(state: GameState): { stage: Stage; levelProgress: number; sessionProgress: number } | null {
  const cur = cafeStage(state);
  const next = STAGES.find((s) => s.stage === cur + 1);
  if (!next) return null;
  const level = levelFromXp(state.xp).level;
  const sessions = completedFocus(state.sessions).length;
  return { stage: next, levelProgress: Math.min(1, level / next.level), sessionProgress: Math.min(1, sessions / next.sessions) };
}
