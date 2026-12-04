import type { GameState } from '../domain/types';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from './migrations';
import { validateState } from './validate';

export const BACKUP_APP_ID = 'focus-coffee';
export const BACKUP_FORMAT = 1;

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  format: number;
  schemaVersion: number;
  exportedAt: string;
  state: GameState;
}

export function createBackup(state: GameState, now = Date.now()): BackupFile {
  // UI queues are transient; don't carry them into another device/install.
  const clean: GameState = { ...state, pendingReward: null, pendingAchievements: [] };
  return {
    app: BACKUP_APP_ID,
    format: BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date(now).toISOString(),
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
  const state = normalizeState(migrated);
  return { ...state, pendingReward: null, pendingAchievements: [] };
}
