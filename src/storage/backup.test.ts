import { createBackup, ImportError, parseBackup, serializeBackup } from './backup';
import { CURRENT_SCHEMA_VERSION } from './migrations';
import { focusSession, onboarded, run, T0 } from '../test/helpers';

function rich() {
  let s = focusSession(onboarded(), 's1', 60, T0);
  s = run(s, { type: 'addTask', id: 't1', input: { title: 'Review notes', category: 'study', priority: 'medium', dueDate: '2026-12-20' }, now: T0 });
  return { ...s, wallet: { ...s.wallet, balance: 400, totalEarned: 400 } };
}

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as ImportError).code;
  }
  return 'no error';
};

describe('backup export / import', () => {
  it('round-trips the full progress', () => {
    const s = run(rich(), { type: 'buyItem', itemId: 'plant-cactus', txId: 'x1', now: T0 });
    const restored = parseBackup(serializeBackup(s, T0));
    expect(restored.wallet).toEqual(s.wallet);
    expect(restored.cafe).toEqual(s.cafe);
    expect(restored.tasks).toEqual(s.tasks);
    expect(restored.sessions).toEqual(s.sessions);
    expect(restored.achievements).toEqual(s.achievements);
    expect(restored.profile).toEqual(s.profile);
  });

  it('labels the file with app id and schema version, without transient UI queues', () => {
    const b = createBackup(rich(), T0);
    expect(b).toMatchObject({ app: 'focus-coffee', schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: new Date(T0).toISOString() });
    expect(b.state.pendingReward).toBeNull();
    expect(b.state.pendingAchievements).toEqual([]);
  });

  it('rejects invalid JSON, foreign files and newer versions', () => {
    expect(code(() => parseBackup('{oops'))).toBe('invalidJson');
    expect(code(() => parseBackup(JSON.stringify({ hello: 'world' })))).toBe('notABackup');
    const newer = { ...createBackup(rich()), schemaVersion: CURRENT_SCHEMA_VERSION + 1 };
    expect(code(() => parseBackup(JSON.stringify(newer)))).toBe('newerVersion');
  });

  it('rejects tampered or damaged data', () => {
    const b = createBackup(rich());
    const negative = structuredClone(b);
    negative.state.wallet.balance = -100;
    expect(code(() => parseBackup(JSON.stringify(negative)))).toBe('invalidData');
    const fractional = structuredClone(b);
    fractional.state.wallet.balance = 10.5;
    expect(code(() => parseBackup(JSON.stringify(fractional)))).toBe('invalidData');
    const dupSessions = structuredClone(b);
    dupSessions.state.sessions.push(dupSessions.state.sessions[0]);
    expect(code(() => parseBackup(JSON.stringify(dupSessions)))).toBe('invalidData');
    const missing = structuredClone(b) as unknown as { state: Record<string, unknown> };
    delete missing.state.tasks;
    expect(code(() => parseBackup(JSON.stringify(missing)))).toBe('invalidData');
  });

  it('rejects oversized files', () => {
    expect(code(() => parseBackup('x'.repeat(11 * 1024 * 1024)))).toBe('tooLarge');
  });
});
