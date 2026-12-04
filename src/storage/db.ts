// IndexedDB persistence.
//
// The whole GameState is stored as ONE record (an "envelope") so every save is atomic:
// coins, sessions and transactions can never be written half-way.
//
// Overwrite protection: each envelope carries a `revision`. A save only succeeds if the
// stored revision still equals the revision this tab loaded. If another tab (or an older
// copy of the app) has written in the meantime, the save is rejected with a conflict and
// the caller reloads instead of clobbering newer progress.
//
// Safety snapshots: before an import, a reset or a schema migration, the previous
// envelope is copied to a snapshot key so it can be recovered.

import { openDB, type IDBPDatabase } from 'idb';
import type { GameState } from '../domain/types';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from './migrations';
import { validateState } from './validate';

export const DB_NAME = 'focus-coffee';
const DB_VERSION = 1;
const STORE = 'kv';
const STATE_KEY = 'state';

export type SnapshotReason = 'pre-import' | 'pre-reset' | 'pre-migration' | 'corrupt';

export interface Envelope {
  schemaVersion: number;
  revision: number;
  savedAt: number;
  state: GameState;
}

export class StorageError extends Error {
  constructor(public code: 'unavailable' | 'conflict' | 'quota' | 'unknown', message?: string) {
    super(message ?? code);
  }
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new StorageError('unavailable'));
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    },
  }).catch((e) => {
    dbPromise = null;
    throw new StorageError('unavailable', String(e));
  });
  return dbPromise;
}

/** Test helper: forget the cached connection. */
export async function closeDb(): Promise<void> {
  if (dbPromise) {
    try {
      (await dbPromise).close();
    } catch {
      /* ignore */
    }
  }
  dbPromise = null;
}

function wrap(e: unknown): StorageError {
  if (e instanceof StorageError) return e;
  const name = (e as { name?: string })?.name;
  if (name === 'QuotaExceededError') return new StorageError('quota', String(e));
  return new StorageError('unknown', String(e));
}

export interface LoadResult {
  state: GameState | null;
  revision: number;
  recoveredFromCorruption?: boolean;
}

export async function loadState(): Promise<LoadResult> {
  try {
    const db = await getDb();
    const env = (await db.get(STORE, STATE_KEY)) as Envelope | undefined;
    if (!env) return { state: null, revision: 0 };
    try {
      let raw = env.state as unknown as Record<string, unknown>;
      if (env.schemaVersion < CURRENT_SCHEMA_VERSION) {
        await db.put(STORE, env, `snapshot:pre-migration:v${env.schemaVersion}`);
        raw = migrate(raw, env.schemaVersion);
      }
      validateState(raw);
      return { state: normalizeState(raw), revision: env.revision };
    } catch {
      // Keep the unreadable record aside instead of deleting it, then start fresh.
      await db.put(STORE, env, `snapshot:corrupt:${Date.now()}`);
      return { state: null, revision: env.revision, recoveredFromCorruption: true };
    }
  } catch (e) {
    throw wrap(e);
  }
}

/**
 * Atomically saves `state` if the stored revision equals `expectedRevision`.
 * Returns the new revision. Throws StorageError('conflict') otherwise.
 */
export async function saveState(state: GameState, expectedRevision: number, now = Date.now()): Promise<number> {
  try {
    const db = await getDb();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const current = (await store.get(STATE_KEY)) as Envelope | undefined;
    const currentRevision = current?.revision ?? 0;
    if (currentRevision !== expectedRevision) {
      tx.abort();
      await tx.done.catch(() => undefined);
      throw new StorageError('conflict');
    }
    const env: Envelope = { schemaVersion: CURRENT_SCHEMA_VERSION, revision: currentRevision + 1, savedAt: now, state };
    await store.put(env, STATE_KEY);
    await tx.done;
    return env.revision;
  } catch (e) {
    throw wrap(e);
  }
}

/** Copies the current envelope to a snapshot key (no-op if nothing is stored yet). */
export async function snapshot(reason: SnapshotReason, now = Date.now()): Promise<void> {
  try {
    const db = await getDb();
    const env = await db.get(STORE, STATE_KEY);
    if (env) await db.put(STORE, env, `snapshot:${reason}:${now}`);
  } catch (e) {
    throw wrap(e);
  }
}

export async function listSnapshots(): Promise<string[]> {
  const db = await getDb();
  const keys = (await db.getAllKeys(STORE)) as string[];
  return keys.filter((k) => k.startsWith('snapshot:'));
}

/** Asks the browser not to evict our data under storage pressure (best effort). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignore */
  }
  return false;
}
