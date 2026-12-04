import { IDBFactory } from 'fake-indexeddb';
import { closeDb, listSnapshots, loadState, saveState, snapshot, StorageError, DB_NAME } from './db';
import { migrate, MigrationError, normalizeState, type Migration } from './migrations';
import { focusSession, onboarded, T0 } from '../test/helpers';
import { openDB } from 'idb';

beforeEach(async () => {
  await closeDb();
  // a brand-new, empty IndexedDB for every test
  globalThis.indexedDB = new IDBFactory();
});

describe('IndexedDB persistence', () => {
  it('returns nothing on first launch', async () => {
    expect(await loadState()).toEqual({ state: null, revision: 0 });
  });

  it('saves and loads the whole game state', async () => {
    const s = focusSession(onboarded(), 's1', 25, T0);
    const rev = await saveState(s, 0);
    expect(rev).toBe(1);
    await closeDb(); // simulate closing and reopening the app
    const loaded = await loadState();
    expect(loaded.revision).toBe(1);
    expect(loaded.state).toEqual(s);
  });

  it('persists a running timer so it survives a restart', async () => {
    const s = { ...onboarded(), activeTimer: { id: 'x', kind: 'focus' as const, minutes: 25, startedAt: T0, pausedAt: null, pausedTotalMs: 0, taskId: null } };
    await saveState(s, 0);
    await closeDb();
    expect((await loadState()).state?.activeTimer).toEqual(s.activeTimer);
  });

  it('rejects stale writes instead of overwriting newer data', async () => {
    const a = onboarded();
    const r1 = await saveState(a, 0);
    const r2 = await saveState(focusSession(a, 's1', 25, T0), r1); // another tab saves
    expect(r2).toBe(2);
    // this tab still thinks the revision is 1 → conflict, nothing overwritten
    await expect(saveState({ ...a, xp: 9999 }, r1)).rejects.toMatchObject({ code: 'conflict' });
    const loaded = await loadState();
    expect(loaded.state?.wallet.balance).toBe(15);
    expect(loaded.state?.xp).toBe(25);
  });

  it('keeps safety snapshots', async () => {
    await saveState(onboarded(), 0);
    await snapshot('pre-import', T0);
    expect(await listSnapshots()).toContain(`snapshot:pre-import:${T0}`);
  });

  it('sets corrupt data aside instead of crashing or deleting it', async () => {
    const db = await openDB(DB_NAME, 1, { upgrade: (d) => void d.createObjectStore('kv') });
    await db.put('kv', { schemaVersion: 1, revision: 3, savedAt: T0, state: { garbage: true } }, 'state');
    db.close();
    const res = await loadState();
    expect(res.state).toBeNull();
    expect(res.recoveredFromCorruption).toBe(true);
    expect(res.revision).toBe(3);
    expect((await listSnapshots()).some((k) => k.startsWith('snapshot:corrupt:'))).toBe(true);
  });

  it('reports storage being unavailable', async () => {
    // @ts-expect-error simulate a browser without IndexedDB
    delete globalThis.indexedDB;
    await expect(loadState()).rejects.toBeInstanceOf(StorageError);
  });
});

describe('migrations', () => {
  it('runs migrations in order up to the target version', () => {
    const steps: Record<number, Migration> = {
      1: (d) => ({ ...d, a: 1 }),
      2: (d) => ({ ...d, b: (d.a as number) + 1 }),
    };
    expect(migrate({ x: 0 }, 1, steps, 3)).toEqual({ x: 0, a: 1, b: 2 });
    expect(migrate({ x: 0 }, 3, steps, 3)).toEqual({ x: 0 });
  });

  it('refuses data from newer versions and missing steps', () => {
    expect(() => migrate({}, 5, {}, 3)).toThrow(MigrationError);
    expect(() => migrate({}, 1, {}, 2)).toThrow(/Missing migration/);
  });

  it('fills missing fields with defaults and repairs the café (forward compatibility)', () => {
    const s = onboarded();
    const raw = JSON.parse(JSON.stringify(s));
    delete raw.settings.sound;
    raw.cafe.equipped.tables = 'table-marble'; // not owned → falls back to starter
    raw.cafe.owned.push('unknown-item');
    const fixed = normalizeState(raw);
    expect(fixed.settings.sound).toBe(true);
    expect(fixed.cafe.equipped.tables).toBe('table-oak');
    expect(fixed.cafe.owned).not.toContain('unknown-item');
  });
});
