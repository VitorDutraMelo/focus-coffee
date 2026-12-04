// Data format versioning. When GameState changes shape:
//  1. bump CURRENT_SCHEMA_VERSION;
//  2. add MIGRATIONS[oldVersion] that converts data from oldVersion to oldVersion + 1.
// Migrations run in order on load and on backup import, and the pre-migration data
// is kept as a snapshot (see db.ts), so updates never wipe existing progress.

import { createInitialState, sanitizeSettings } from '../domain/game';
import { STARTER_EQUIPPED, STARTER_OWNED, getItem } from '../domain/catalog';
import type { GameState } from '../domain/types';

export const CURRENT_SCHEMA_VERSION = 2;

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
  s.settings = sanitizeSettings({ ...base.settings, ...s.settings });
  s.wallet = { ...base.wallet, ...s.wallet };
  const owned = new Set([...STARTER_OWNED, ...(s.cafe?.owned ?? []).filter((id) => getItem(id))]);
  const equipped = { ...STARTER_EQUIPPED };
  for (const [cat, id] of Object.entries(s.cafe?.equipped ?? {})) {
    const item = getItem(id);
    if (item && item.category === cat && owned.has(id)) equipped[item.category] = id;
  }
  s.cafe = { owned: [...owned], equipped };
  s.achievements = { ...(s.achievements ?? {}) };
  s.pendingAchievements = [...(s.pendingAchievements ?? [])];
  s.tasks = (s.tasks ?? []).map((t) => ({ ...t, focusMinutes: t.focusMinutes ?? 0, completedAt: t.completedAt ?? null, dueDate: t.dueDate ?? null }));
  return s;
}
