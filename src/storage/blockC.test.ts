import { IDBFactory } from 'fake-indexeddb';
import v1Backup from '../test/fixtures/backup-v1.json?raw';
import { closeDb, listSnapshotInfo, listSnapshots, loadState, pruneSnapshots, readSnapshot, saveState, snapshot, SNAPSHOTS_PER_REASON } from './db';
import { BACKUP_FORMAT, inspectBackup, serializeBackup } from './backup';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import { categoryTotals, dailySeries, hourHistogram, monthlySeries, mostProductiveHour, rangeBounds, summary } from '../domain/statsRange';
import { heatStep } from '../screens/Stats';
import { APP_VERSION } from '../lib/version';

beforeEach(async () => {
  await closeDb();
  globalThis.indexedDB = new IDBFactory();
});

describe('backup format 2', () => {
  it('writes the app version and a summary, and previews before importing', () => {
    const s = focusSession(onboarded(), 's1', 25, T0);
    const text = serializeBackup(s, T0);
    const raw = JSON.parse(text);
    expect(raw).toMatchObject({ app: 'focus-coffee', format: BACKUP_FORMAT, appVersion: APP_VERSION, summary: { coins: 15, sessions: 1, cafeName: 'Bean There' } });
    const p = inspectBackup(text);
    expect(p.summary.coins).toBe(15);
    expect(p.state.wallet).toEqual(s.wallet);
    expect(p.state.pendingCelebrations).toEqual([]);
  });

  it('still reads V1.0 backups (format 1, schema 1)', () => {
    const p = inspectBackup(v1Backup);
    expect(p.schemaVersion).toBe(1);
    expect(p.appVersion).toBeNull();
    expect(p.summary.coins).toBe(155);
  });

  it('round-trips everything exactly', () => {
    let s = focusSession(onboarded(), 's1', 50, T0);
    s = run(s, { type: 'setGoals', daily: 60, weekly: 300, restDays: [0], now: T0 });
    const back = inspectBackup(serializeBackup(s, T0)).state;
    expect(back).toEqual({ ...s, pendingReward: null, pendingAchievements: [], pendingCelebrations: [] });
  });
});

describe('safety copies', () => {
  it('keeps the newest few per reason and never prunes damaged or pre-update copies', async () => {
    await saveState(onboarded(), 0);
    for (let i = 0; i < SNAPSHOTS_PER_REASON + 3; i++) await snapshot('manual', T0 + i);
    await snapshot('corrupt', T0);
    const keys = await listSnapshots();
    expect(keys.filter((k) => k.startsWith('snapshot:manual:'))).toHaveLength(SNAPSHOTS_PER_REASON);
    expect(keys).toContain(`snapshot:manual:${T0 + SNAPSHOTS_PER_REASON + 2}`);
    expect(keys).toContain(`snapshot:corrupt:${T0}`);
    expect(await pruneSnapshots()).toBe(0);
  });

  it('lists and restores a safety copy as a validated state', async () => {
    const s = focusSession(onboarded(), 's1', 25, T0);
    await saveState(s, 0);
    await snapshot('pre-import', T0 + 5);
    const info = await listSnapshotInfo();
    expect(info[0]).toMatchObject({ reason: 'pre-import', at: T0 + 5, coins: 15, sessions: 1, readable: true });
    expect((await readSnapshot(info[0].key))?.wallet.balance).toBe(15);
    expect(await readSnapshot('state')).toBeNull();
  });

  it('crash recovery: unreadable data is set aside, never deleted', async () => {
    const { openDB } = await import('idb');
    const db = await openDB('focus-coffee', 1, { upgrade: (d) => void d.createObjectStore('kv') });
    await db.put('kv', { schemaVersion: 3, revision: 4, savedAt: T0, state: { garbage: true } }, 'state');
    db.close();
    const res = await loadState();
    expect(res.recoveredFromCorruption).toBe(true);
    expect((await listSnapshots()).some((k) => k.startsWith('snapshot:corrupt:'))).toBe(true);
    const info = await listSnapshotInfo();
    expect(info.find((x) => x.reason === 'corrupt')?.readable).toBe(false);
  });
});

describe('statistics', () => {
  const build = () => {
    let s = onboarded(T0 - 40 * 24 * 60 * MIN);
    s = run(s, { type: 'addTask', id: 't1', input: { title: 'Study', category: 'study', priority: 'low', dueDate: null }, now: T0 });
    s = focusSession(s, 'a', 25, T0, 't1'); // 09:00–09:25
    s = focusSession(s, 'b', 50, T0 + 60 * MIN); // 10:00–10:50
    s = focusSession(s, 'c', 60, T0 - 24 * 60 * MIN); // yesterday
    return s;
  };

  it('summarises today, week, month and all time', () => {
    const s = build();
    const now = T0 + 3 * 60 * MIN;
    expect(summary(s, 'today', now)).toMatchObject({ minutes: 75, sessions: 2, goalDays: 1, days: 1, dailyAverage: 75 });
    expect(summary(s, 'week', now).minutes).toBe(135);
    expect(summary(s, 'total', now).sessions).toBe(3);
    const r = rangeBounds('month', now, s.profile.createdAt);
    expect(new Date(r.from).getDate()).toBe(1);
  });

  it('finds productive hours and per-category minutes', () => {
    const s = build();
    const h = hourHistogram(s.sessions);
    expect(h[9]).toBe(25 + 60);
    expect(h[10]).toBe(50);
    expect(mostProductiveHour(h)).toBe(9);
    expect(mostProductiveHour(new Array(24).fill(0))).toBeNull();
    expect(categoryTotals(s.sessions)).toEqual({ work: 0, study: 25, personal: 0, none: 110 });
  });

  it('builds daily and monthly series', () => {
    const s = build();
    const d = dailySeries(s.sessions, T0, 7);
    expect(d).toHaveLength(7);
    expect(d.at(-1)!.value).toBe(75);
    expect(d.at(-2)!.value).toBe(60);
    const m = monthlySeries(s.sessions, T0, 6);
    expect(m).toHaveLength(6);
    // T0 is 1 December, so yesterday's 60 min belong to November.
    expect(m.at(-1)!.value).toBe(75);
    expect(m.at(-2)!.value).toBe(60);
    expect([0, 10, 20, 30, 60].map((x) => heatStep(x, 25))).toEqual([0, 1, 2, 3, 4]);
  });
});
