import { CATALOG, lockReason, type UnlockContext } from './catalog';
import { levelFromXp } from './economy';
import { cafeStage } from './evolution';
import type { GameState } from './types';

/** Coin-shop items with an unlock rule that the player has already met (for the "unlocked" notice). */
export function unlockedItemIds(state: GameState): string[] {
  const ctx: UnlockContext = { level: levelFromXp(state.xp).level, stage: cafeStage(state), achievements: state.achievements };
  return CATALOG.filter((i) => i.unlock && !lockReason(i, ctx)).map((i) => i.id);
}
