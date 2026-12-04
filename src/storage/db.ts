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

export type SnapshotReason = 'pre-import' | 'pre-reset' | 'pre-migration' | 'pre-restore' | 'corrupt' | 'manual';

/** Safety copies kept per reason (older ones are pruned; corrupt records are never pruned). */
export const SNAPSHOTS_PER_REASON = 5;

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
    await pruneSnapshots();
  } catch (e) {
    throw wrap(e);
  }
}

export async function listSnapshots(): Promise<string[]> {
  const db = await getDb();
  const keys = (await db.getAllKeys(STORE)) as string[];
  return keys.filter((k) => k.startsWith('snapshot:'));
}

export interface SnapshotInfo {
  key: string;
  reason: string;
  at: number;
  schemaVersion: number;
  coins: number;
  sessions: number;
  readable: boolean;
}

function parseKey(key: string): { reason: string; at: number } {
  const [, reason = '', tail = ''] = key.split(':');
  const at = Number(tail);
  return { reason, at: Number.isFinite(at) ? at : 0 };
}

/** Removes the oldest snapshots beyond SNAPSHOTS_PER_REASON for each reason. */
export async function pruneSnapshots(): Promise<number> {
  const db = await getDb();
  const groups = new Map<string, { key: string; at: number }[]>();
  for (const key of await listSnapshots()) {
    const { reason, at } = parseKey(key);
    if (reason === 'corrupt' || reason === 'pre-migration') continue;
    groups.set(reason, [...(groups.get(reason) ?? []), { key, at }]);
  }
  let removed = 0;
  for (const list of groups.values()) {
    list.sort((a, b) => b.at - a.at);
    for (const old of list.slice(SNAPSHOTS_PER_REASON)) {
      await db.delete(STORE, old.key);
      removed++;
    }
  }
  return removed;
}

/** Safety copies, newest first, with enough detail to choose one. */
export async function listSnapshotInfo(): Promise<SnapshotInfo[]> {
  const db = await getDb();
  const out: SnapshotInfo[] = [];
  for (const key of await listSnapshots()) {
    const env = (await db.get(STORE, key)) as Envelope | undefined;
    const { reason, at } = parseKey(key);
    const st = env?.state as Partial<GameState> | undefined;
    out.push({
      key,
      reason,
      at: at || env?.savedAt || 0,
      schemaVersion: env?.schemaVersion ?? 0,
      coins: st?.wallet?.balance ?? 0,
      sessions: Array.isArray(st?.sessions) ? st.sessions.length : 0,
      readable: !!readEnvelope(env),
    });
  }
  return out.sort((a, b) => b.at - a.at);
}

function readEnvelope(env: Envelope | undefined): GameState | null {
  if (!env || typeof env.schemaVersion !== 'number') return null;
  try {
    const raw = migrate(env.state as unknown, env.schemaVersion);
    validateState(raw);
    return normalizeState(raw);
  } catch {
    return null;
  }
}

/** Reads a snapshot as a validated, migrated state (null if it can't be used). */
export async function readSnapshot(key: string): Promise<GameState | null> {
  if (!key.startsWith('snapshot:')) return null;
  const db = await getDb();
  return readEnvelope((await db.get(STORE, key)) as Envelope | undefined);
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
