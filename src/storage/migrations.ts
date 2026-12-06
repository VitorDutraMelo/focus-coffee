// Data format versioning. When GameState changes shape:
//  1. bump CURRENT_SCHEMA_VERSION;
//  2. add MIGRATIONS[oldVersion] that converts data from oldVersion to oldVersion + 1.
// Migrations run in order on load and on backup import, and the pre-migration data
// is kept as a snapshot (see db.ts), so updates never wipe existing progress.

import { isValidTime } from '../domain/timerModes';
import { createInitialState, sanitizeSettings } from '../domain/game';
import { STARTER_EQUIPPED, STARTER_OWNED, getItem } from '../domain/catalog';
import { defaultPet, isValidPet, isValidStyle } from '../domain/customize';
import { levelFromXp } from '../domain/economy';
import { stageFor } from '../domain/evolution';
import { defaultGoals, isValidGoal } from '../domain/goals';
import { defaultAds, defaultEntitlements, getPaidItem, hasAccess, sanitizeAds, sanitizeEntitlements } from '../domain/monetization';
import type { GameState } from '../domain/types';

export const CURRENT_SCHEMA_VERSION = 4;

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});

/**
 * MIGRATIONS[n] migrates schema n → n + 1. Version 1 is the first public format (V1.0).
 * Migrations only ADD fields with safe defaults: nothing a user earned is ever removed.
 */
export const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2 (V1.1): theme and ambient sound preferences.
  1: (d) => {
    const settings = obj(d.settings);
    return {
      ...d,
      settings: { theme: 'system', ambient: 'off', ambientVolume: 0.6, ...settings },
    };
  },
  // v2 → v3 (V1.1): goals, missions, collectibles, customisation, café stages.
  2: (d) => {
    const profile = obj(d.profile);
    const sessions = Array.isArray(d.sessions) ? (d.sessions as Obj[]) : [];
    const done = sessions.filter((x) => x.kind === 'focus' && x.status === 'completed').length;
    const xp = typeof d.xp === 'number' ? d.xp : 0;
    return {
      ...d,
      profile: { style: null, pet: defaultPet(), ...profile },
      goals: d.goals ?? defaultGoals(),
      missions: d.missions ?? {},
      collectibles: d.collectibles ?? [],
      // Existing cafés are already at their stage: don't replay celebrations for it.
      stageSeen: d.stageSeen ?? stageFor(levelFromXp(xp).level, done),
      pendingCelebrations: [],
    };
  },
  // v3 → v4 (V1.2): Google Play entitlements (empty until the store confirms a purchase) and ad pacing.
  3: (d) => ({ ...d, entitlements: defaultEntitlements(), ads: defaultAds() }),
};

export class MigrationError extends Error {}

export function migrate(
  data: unknown,
  fromVersion: number,
  migrations: Record<number, Migration> = MIGRATIONS,
  target: number = CURRENT_SCHEMA_VERSION,
): Record<string, unknown> {
  if (!data || typeof data !== 'object') throw new MigrationError('Invalid data');
  if (!Number.isInteger(fromVersion) || fromVersion < 1) throw new MigrationError('Invalid schema version');
  if (fromVersion > target) throw new MigrationError('Data comes from a newer version of the app');
  let current = data as Record<string, unknown>;
  for (let v = fromVersion; v < target; v++) {
    const step = migrations[v];
    if (!step) throw new MigrationError(`Missing migration from ${v}`);
    current = step(current);
  }
  return current;
}

/**
 * Fills in any missing fields with defaults (forward compatible with additive changes)
 * and repairs cafe invariants. Assumes the data already passed validation.
 */
export function normalizeState(raw: Record<string, unknown>): GameState {
  const base = createInitialState();
  const s = { ...base, ...(raw as Partial<GameState>) } as GameState;
  s.profile = { ...base.profile, ...s.profile };
  if (s.profile.style && !isValidStyle(s.profile.style)) s.profile.style = null;
  if (!s.profile.pet || !isValidPet(s.profile.pet)) s.profile.pet = defaultPet();
  const g = { ...base.goals, ...(s.goals ?? {}) };
  s.goals = isValidGoal(g.daily, g.weekly, g.restDays ?? []) ? { ...g, history: Array.isArray(g.history) ? g.history : [] } : defaultGoals();
  s.missions = { ...(s.missions ?? {}) };
  s.collectibles = [...(s.collectibles ?? [])];
  s.stageSeen = typeof s.stageSeen === 'number' ? s.stageSeen : 1;
  s.pendingCelebrations = [...(s.pendingCelebrations ?? [])];
  s.settings = sanitizeSettings({ ...base.settings, ...s.settings });
  s.entitlements = sanitizeEntitlements(s.entitlements);
  s.ads = sanitizeAds(s.ads);
  s.wallet = { ...base.wallet, ...s.wallet };
  const owned = new Set([...STARTER_OWNED, ...(s.cafe?.owned ?? []).filter((id) => getItem(id) && !getPaidItem(id))]);
  const equipped: GameState['cafe']['equipped'] = { ...STARTER_EQUIPPED };
  for (const [cat, id] of Object.entries(s.cafe?.equipped ?? {})) {
    const item = getItem(id);
    const usable = getPaidItem(id) ? hasAccess({ ...s, cafe: { owned: [], equipped: {} as never } }, id, Date.now()) : owned.has(id);
    if (item && item.category === cat && usable) equipped[item.category] = id;
  }
  s.cafe = { owned: [...owned], equipped };
  s.achievements = { ...(s.achievements ?? {}) };
  s.pendingAchievements = [...(s.pendingAchievements ?? [])];
  s.tasks = (s.tasks ?? []).map((t) => {
    const dueDate = t.dueDate ?? null;
    return { ...t, focusMinutes: t.focusMinutes ?? 0, completedAt: t.completedAt ?? null, dueDate, dueTime: dueDate && isValidTime(t.dueTime) ? t.dueTime : null };
  });
  return s;
}
