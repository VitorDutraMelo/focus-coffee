import { defaultEntitlements } from '../domain/monetization';
import type { GameState } from '../domain/types';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from './migrations';
import { validateState } from './validate';
import { APP_VERSION } from '../lib/version';

export const BACKUP_APP_ID = 'focus-coffee';
/** 1 = V1.0; 2 = V1.1 (adds appVersion and a summary used to preview the file before importing). */
export const BACKUP_FORMAT = 2;

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  format: number;
  schemaVersion: number;
  exportedAt: string;
  appVersion?: string;
  summary?: BackupSummary;
  state: GameState;
}

export interface BackupSummary {
  coins: number;
  xp: number;
  sessions: number;
  tasks: number;
  items: number;
  cafeName: string;
}

export function summarize(s: GameState): BackupSummary {
  return {
    coins: s.wallet.balance,
    xp: s.xp,
    sessions: s.sessions.filter((x) => x.kind === 'focus' && x.status === 'completed').length,
    tasks: s.tasks.length,
    items: s.cafe.owned.length,
    cafeName: s.profile.cafeName,
  };
}

export interface ParsedBackup {
  state: GameState;
  schemaVersion: number;
  exportedAt: string | null;
  appVersion: string | null;
  summary: BackupSummary;
}

export function createBackup(state: GameState, now = Date.now()): BackupFile {
  // UI queues are transient; don't carry them into another device/install.
  // Purchases are never written to a backup: Google Play is their only source (no sharing premium by file).
  const clean: GameState = { ...state, pendingReward: null, pendingAchievements: [], pendingCelebrations: [], entitlements: defaultEntitlements() };
  return {
    app: BACKUP_APP_ID,
    format: BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date(now).toISOString(),
    appVersion: APP_VERSION,
    summary: summarize(clean),
    state: clean,
  };
}

export function serializeBackup(state: GameState, now = Date.now()): string {
  return JSON.stringify(createBackup(state, now), null, 2);
}

export function backupFileName(now = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `focus-coffee-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export type ImportErrorCode = 'invalidJson' | 'notABackup' | 'newerVersion' | 'invalidData' | 'tooLarge';

export class ImportError extends Error {
  constructor(public code: ImportErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

/** Parses and validates a backup file. Never touches storage. */
export function parseBackup(text: string): GameState {
  return inspectBackup(text).state;
}

/** Like parseBackup, plus the file's metadata for a preview before importing. */
export function inspectBackup(text: string): ParsedBackup {
  if (text.length > MAX_BACKUP_BYTES) throw new ImportError('tooLarge');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError('invalidJson');
  }
  if (!raw || typeof raw !== 'object') throw new ImportError('notABackup');
  const b = raw as Partial<BackupFile>;
  if (b.app !== BACKUP_APP_ID || typeof b.schemaVersion !== 'number' || !b.state) throw new ImportError('notABackup');
  if (b.schemaVersion > CURRENT_SCHEMA_VERSION) throw new ImportError('newerVersion');
  let migrated: Record<string, unknown>;
  try {
    migrated = migrate(b.state, b.schemaVersion);
    validateState(migrated);
  } catch (e) {
    throw new ImportError('invalidData', (e as Error).message);
  }
  // Purchases never travel in a backup: drop them before normalising, so paid items equipped in the file revert to free ones.
  const state: GameState = { ...normalizeState({ ...migrated, entitlements: defaultEntitlements() }), pendingReward: null, pendingAchievements: [], pendingCelebrations: [] };
  return {
    state,
    schemaVersion: b.schemaVersion,
    exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : null,
    appVersion: typeof b.appVersion === 'string' ? b.appVersion : null,
    summary: summarize(state),
  };
}
