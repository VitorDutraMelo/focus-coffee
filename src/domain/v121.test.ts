// V1.2.1: rewards are granted exactly once however the app learns that a timer ended
// (foreground tick, return from background, reopening after a notification), and the
// new preferences survive saves, migrations and backups.
import { describe, expect, it } from 'vitest';
import { reduce } from './game';
import { MIN, onboarded, run, T0 } from '../test/helpers';
import { normalizeState } from '../storage/migrations';
import { parseBackup, serializeBackup } from '../storage/backup';

const start = (now = T0) => run(onboarded(), { type: 'startTimer', id: 'f1', kind: 'focus', minutes: 25, taskId: null, now });

describe('rewards are granted once', () => {
  it('repeated ticks, late ticks and a reload never pay twice', () => {
    let s = start();
    s = run(s, { type: 'tick', now: T0 + 25 * MIN });
    const coins = s.wallet.balance;
    const sessions = s.sessions.length;
    s = run(s, { type: 'tick', now: T0 + 25 * MIN + 1 }, { type: 'tick', now: T0 + 3 * 60 * MIN });
    expect(s.wallet.balance).toBe(coins);
    expect(s.sessions).toHaveLength(sessions);
    // Reloading an old copy that still has the timer (e.g. another tab) can't pay it again.
    const stale = { ...s, activeTimer: start().activeTimer };
    const again = reduce(stale, { type: 'tick', now: T0 + 4 * 60 * MIN }).state;
    expect(again.wallet.balance).toBe(coins);
    expect(again.transactions.filter((t) => t.refId === 'f1')).toHaveLength(1);
  });

  it('a session that ended while the app was closed is reconciled from timestamps and paid once', () => {
    const s = run(start(), { type: 'tick', now: T0 + 9 * 60 * MIN });
    expect(s.sessions.find((x) => x.id === 'f1')).toMatchObject({ status: 'completed', endedAt: T0 + 25 * MIN });
    expect(s.pendingReward?.sessionId).toBe('f1');
  });

  it('a cancelled session pays nothing', () => {
    const s = run(start(), { type: 'cancelTimer', now: T0 + 10 * MIN }, { type: 'tick', now: T0 + 30 * MIN });
    expect(s.transactions.filter((t) => t.refId === 'f1')).toHaveLength(0);
  });
});

describe('preferences and data are preserved', () => {
  it('a V1.2 save without the new fields loads with defaults and keeps everything else', () => {
    const s = run(onboarded(), { type: 'addTask', id: 't1', input: { title: 'Old', category: 'work', priority: 'high', dueDate: '2026-12-10' }, now: T0 });
    const v12 = JSON.parse(JSON.stringify(s));
    v12.settings.notify = { session: false, break: true, daily: '08:15', goal: true };
    delete v12.tasks[0].dueTime;
    const loaded = normalizeState(v12);
    expect(loaded.settings.notify).toMatchObject({ session: false, break: true, daily: '08:15', goal: true, tasks: true, vibrate: true, quiet: { enabled: false } });
    expect(loaded.tasks[0]).toMatchObject({ title: 'Old', dueDate: '2026-12-10', dueTime: null });
    expect(loaded.wallet).toEqual(s.wallet);
  });

  it('backups keep quiet hours, vibration and task times', () => {
    let s = run(onboarded(), { type: 'addTask', id: 't1', input: { title: 'Call', category: 'work', priority: 'high', dueDate: '2026-12-10', dueTime: '16:45' }, now: T0 });
    s = run(s, { type: 'updateSettings', patch: { notify: { ...s.settings.notify, vibrate: false, tasks: false, quiet: { enabled: true, start: '23:00', end: '07:00' } } } });
    const back = parseBackup(serializeBackup(s, T0));
    expect(back.settings.notify).toMatchObject({ vibrate: false, tasks: false, quiet: { enabled: true, start: '23:00', end: '07:00' } });
    expect(back.tasks[0].dueTime).toBe('16:45');
  });

  it('changing one notification option keeps the others', () => {
    const s = onboarded();
    const next = run(s, { type: 'updateSettings', patch: { notify: { ...s.settings.notify, daily: '09:00' } } });
    expect(next.settings.notify).toEqual({ ...s.settings.notify, daily: '09:00' });
    expect(next.settings.sound).toBe(s.settings.sound);
  });
});
