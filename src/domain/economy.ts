// Virtual economy rules. Coins have no real-world monetary value.
// The rules here are documented in GAME_RULES.md — keep both in sync.

export const PRESET_MINUTES = [25, 50, 60] as const;
export const CUSTOM_MIN_MINUTES = 5;
export const CUSTOM_MAX_MINUTES = 180;
export const BREAK_MINUTES = { shortBreak: 5, longBreak: 15 } as const;

/** Reward curve anchor points (minutes → coins). */
const ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [25, 15],
  [50, 35],
  [60, 50],
];
/** Beyond 60 minutes each extra minute pays the same rate as the 60-minute session. */
const RATE_AFTER_LAST = 50 / 60;

/**
 * Coins for a completed focus session of `minutes` length.
 * - 25 → 15, 50 → 35, 60 → 50 (official presets).
 * - Custom durations: linear interpolation between anchors, rounded down.
 * - Above 60 min: 50 + (minutes − 60) × 50/60, rounded down.
 */
export function coinsForMinutes(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  const m = Math.min(minutes, CUSTOM_MAX_MINUTES);
  for (let i = 1; i < ANCHORS.length; i++) {
    const [x1, y1] = ANCHORS[i];
    const [x0, y0] = ANCHORS[i - 1];
    if (m <= x1) return Math.floor(y0 + ((m - x0) * (y1 - y0)) / (x1 - x0));
  }
  const [lastX, lastY] = ANCHORS[ANCHORS.length - 1];
  return Math.floor(lastY + (m - lastX) * RATE_AFTER_LAST);
}

/** 1 XP per focused minute. */
export function xpForMinutes(minutes: number): number {
  return Math.max(0, Math.floor(minutes));
}

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return 100 + (level - 1) * 50;
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level. */
  current: number;
  /** XP needed to finish the current level. */
  needed: number;
  progress: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  const needed = xpToNext(level);
  return { level, current: rest, needed, progress: rest / needed };
}

export function isValidCustomMinutes(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= CUSTOM_MIN_MINUTES && minutes <= CUSTOM_MAX_MINUTES;
}
