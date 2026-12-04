import { reduce } from './game';
import { CATALOG } from './catalog';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import type { GameState } from './types';

const DAY = 24 * 60 * MIN;

describe('onboarding', () => {
  it('requires name and café name', () => {
    const s = onboarded();
    expect(s.onboarded).toBe(true);
    expect(s.profile).toMatchObject({ name: 'Ana', cafeName: 'Bean There', characterId: 'mia' });
    const blank = reduce({ ...s, onboarded: false }, { type: 'onboard', name: ' ', cafeName: 'x', characterId: 'leo', locale: 'pt-BR', now: T0 });
    expect(blank.state.onboarded).toBe(false);
  });

  it('starts with a free café and zero coins', () => {
    const s = onboarded();
    expect(s.wallet.balance).toBe(0);
    expect(Object.values(s.cafe.equipped).every((id) => s.cafe.owned.includes(id))).toBe(true);
  });
});

describe('focus sessions', () => {
  it('rewards a completed session once with coins and XP', () => {
    const s = focusSession(onboarded(), 's1', 25, T0);
    expect(s.activeTimer).toBeNull();
    expect(s.wallet).toMatchObject({ balance: 15, totalEarned: 15 });
    expect(s.xp).toBe(25);
    expect(s.sessions).toHaveLength(1);
    expect(s.sessions[0]).toMatchObject({ id: 's1', status: 'completed', coins: 15 });
    expect(s.transactions).toHaveLength(1);
    expect(s.pendingReward).toMatchObject({ sessionId: 's1', coins: 15, xp: 25 });
  });

  it('does not complete before the time is up', () => {
    const s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 }, { type: 'tick', now: T0 + 24 * MIN });
    expect(s.activeTimer).not.toBeNull();
    expect(s.wallet.balance).toBe(0);
  });

  it('never pays twice for the same session (repeated ticks)', () => {
    let s = focusSession(onboarded(), 's1', 50, T0);
    s = run(s, { type: 'tick', now: T0 + 51 * MIN }, { type: 'tick', now: T0 + 52 * MIN });
    expect(s.wallet.balance).toBe(35);
    expect(s.transactions).toHaveLength(1);
  });

  it('never pays twice when a session id is replayed (e.g. stale tab or restored timer)', () => {
    const s = focusSession(onboarded(), 's1', 25, T0);
    const replay = focusSession(s, 's1', 25, T0 + 60 * MIN);
    expect(replay.wallet.balance).toBe(15);
    expect(replay.sessions.filter((x) => x.id === 's1')).toHaveLength(1);
  });

  it('gives nothing for cancelled sessions but keeps them in history', () => {
    const s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 60, taskId: null, now: T0 }, { type: 'cancelTimer', now: T0 + 59 * MIN }, { type: 'tick', now: T0 + 61 * MIN });
    expect(s.wallet.balance).toBe(0);
    expect(s.xp).toBe(0);
    expect(s.sessions[0]).toMatchObject({ status: 'cancelled', coins: 0 });
  });

  it('pause and resume shift the end time', () => {
    let s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 }, { type: 'pauseTimer', now: T0 + 10 * MIN });
    s = run(s, { type: 'tick', now: T0 + 40 * MIN });
    expect(s.activeTimer).not.toBeNull(); // paused: no completion
    s = run(s, { type: 'resumeTimer', now: T0 + 40 * MIN }, { type: 'tick', now: T0 + 54 * MIN });
    expect(s.activeTimer).not.toBeNull();
    s = run(s, { type: 'tick', now: T0 + 55 * MIN });
    expect(s.wallet.balance).toBe(15);
  });

  it('completes a session that ended while the app was closed (recovery)', () => {
    const started = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 });
    const reopened: GameState = JSON.parse(JSON.stringify(started));
    const s = run(reopened, { type: 'tick', now: T0 + 3 * 60 * MIN });
    expect(s.wallet.balance).toBe(15);
    expect(s.sessions[0].endedAt).toBe(T0 + 25 * MIN); // dated at the real end, not at reopening
  });

  it('allows only one timer at a time and validates durations', () => {
    const s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: null, now: T0 });
    expect(reduce(s, { type: 'startTimer', id: 's2', kind: 'focus', minutes: 25, taskId: null, now: T0 }).error).toBe('timerRunning');
    const fresh = onboarded();
    expect(reduce(fresh, { type: 'startTimer', id: 'x', kind: 'focus', minutes: 3, taskId: null, now: T0 }).error).toBe('invalidDuration');
    expect(reduce(fresh, { type: 'startTimer', id: 'x', kind: 'focus', minutes: 181, taskId: null, now: T0 }).error).toBe('invalidDuration');
    // V1.1: break lengths are configurable (1–60 min) but still bounded.
    expect(reduce(fresh, { type: 'startTimer', id: 'x', kind: 'shortBreak', minutes: 61, taskId: null, now: T0 }).error).toBe('invalidDuration');
    expect(reduce(fresh, { type: 'startTimer', id: 'x', kind: 'focus', minutes: 42, taskId: null, now: T0 }).error).toBeUndefined();
  });

  it('pays custom sessions with the proportional rule', () => {
    expect(focusSession(onboarded(), 's1', 90, T0).wallet.balance).toBe(75);
  });

  it('breaks never pay coins or XP', () => {
    const s = run(onboarded(), { type: 'startTimer', id: 'b1', kind: 'shortBreak', minutes: 5, taskId: null, now: T0 }, { type: 'tick', now: T0 + 5 * MIN });
    expect(s.activeTimer).toBeNull();
    expect(s.wallet.balance).toBe(0);
    expect(s.xp).toBe(0);
    expect(s.pendingReward).toBeNull();
    expect(s.sessions[0]).toMatchObject({ kind: 'shortBreak', status: 'completed' });
  });

  it('levels up and reports it', () => {
    let s = focusSession(onboarded(), 's1', 60, T0);
    expect(s.pendingReward?.leveledUpTo).toBeNull();
    s = focusSession(s, 's2', 60, T0 + 2 * 60 * MIN);
    expect(s.pendingReward?.leveledUpTo).toBe(2);
  });
});

describe('tasks', () => {
  const input = { title: '  Finish project proposal ', category: 'work' as const, priority: 'high' as const, dueDate: '2026-12-10' };

  it('creates, edits, completes and deletes', () => {
    let s = run(onboarded(), { type: 'addTask', id: 't1', input, now: T0 });
    expect(s.tasks[0]).toMatchObject({ id: 't1', title: 'Finish project proposal', done: false });
    s = run(s, { type: 'updateTask', id: 't1', input: { title: 'Proposal v2', category: 'study', dueDate: '' } });
    expect(s.tasks[0]).toMatchObject({ title: 'Proposal v2', category: 'study', dueDate: null });
    s = run(s, { type: 'toggleTask', id: 't1', now: T0 + MIN });
    expect(s.tasks[0]).toMatchObject({ done: true, completedAt: T0 + MIN });
    s = run(s, { type: 'toggleTask', id: 't1', now: T0 + 2 * MIN });
    expect(s.tasks[0]).toMatchObject({ done: false, completedAt: null });
    s = run(s, { type: 'deleteTask', id: 't1' });
    expect(s.tasks).toHaveLength(0);
  });

  it('rejects empty titles', () => {
    const s = onboarded();
    expect(reduce(s, { type: 'addTask', id: 't1', input: { ...input, title: '   ' }, now: T0 }).error).toBe('invalidTask');
  });

  it('never pays coins for completing tasks (anti-farming)', () => {
    let s = onboarded();
    for (let i = 0; i < 20; i++) s = run(s, { type: 'addTask', id: `t${i}`, input, now: T0 }, { type: 'toggleTask', id: `t${i}`, now: T0 });
    expect(s.wallet.balance).toBe(0);
  });

  it('credits focused minutes to a linked task', () => {
    let s = run(onboarded(), { type: 'addTask', id: 't1', input, now: T0 });
    s = focusSession(s, 's1', 25, T0, 't1');
    expect(s.tasks[0].focusMinutes).toBe(25);
    expect(s.sessions[0].taskId).toBe('t1');
  });

  it('ignores links to tasks that do not exist and unlinks deleted tasks', () => {
    let s = run(onboarded(), { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: 'ghost', now: T0 });
    expect(s.activeTimer?.taskId).toBeNull();
    s = run(onboarded(), { type: 'addTask', id: 't1', input, now: T0 }, { type: 'startTimer', id: 's1', kind: 'focus', minutes: 25, taskId: 't1', now: T0 }, { type: 'deleteTask', id: 't1' });
    expect(s.activeTimer?.taskId).toBeNull();
  });
});

describe('shop', () => {
  const rich = (coins: number): GameState => ({ ...onboarded(), wallet: { balance: coins, totalEarned: coins, totalSpent: 0 } });

  it('has at least 12 purchasable items with art-ready ids in every category', () => {
    expect(CATALOG.filter((i) => i.price > 0).length).toBeGreaterThanOrEqual(12);
    expect(new Set(CATALOG.map((i) => i.id)).size).toBe(CATALOG.length);
  });

  it('buys an item, deducts coins, adds to inventory and equips it', () => {
    const s = run(rich(1000), { type: 'buyItem', itemId: 'chair-armchair', txId: 'x1', now: T0 });
    expect(s.wallet).toMatchObject({ balance: 200, totalSpent: 800 });
    expect(s.cafe.owned).toContain('chair-armchair');
    expect(s.cafe.equipped.chairs).toBe('chair-armchair');
    expect(s.transactions.at(-1)).toMatchObject({ type: 'spend', amount: 800, refId: 'chair-armchair' });
  });

  it('refuses purchases without enough coins and never goes negative', () => {
    const r = reduce(rich(799), { type: 'buyItem', itemId: 'chair-armchair', txId: 'x1', now: T0 });
    expect(r.error).toBe('insufficientFunds');
    expect(r.state.wallet.balance).toBe(799);
    expect(r.state.cafe.owned).not.toContain('chair-armchair');
  });

  it('refuses buying the same item twice and unknown items', () => {
    const s = run(rich(2000), { type: 'buyItem', itemId: 'plant-hanging', txId: 'x1', now: T0 });
    expect(reduce(s, { type: 'buyItem', itemId: 'plant-hanging', txId: 'x2', now: T0 }).error).toBe('alreadyOwned');
    expect(reduce(s, { type: 'buyItem', itemId: 'gold-throne', txId: 'x3', now: T0 }).error).toBe('unknownItem');
    expect(s.wallet.balance).toBe(1650);
  });

  it('keeps replaced items in the inventory and lets you swap back', () => {
    let s = run(rich(2000), { type: 'buyItem', itemId: 'table-marble', txId: 'x1', now: T0 }, { type: 'buyItem', itemId: 'table-blue', txId: 'x2', now: T0 });
    expect(s.cafe.equipped.tables).toBe('table-blue');
    expect(s.cafe.owned).toEqual(expect.arrayContaining(['table-oak', 'table-marble', 'table-blue']));
    s = run(s, { type: 'equipItem', itemId: 'table-marble' });
    expect(s.cafe.equipped.tables).toBe('table-marble');
    s = run(s, { type: 'equipItem', itemId: 'table-oak' });
    expect(s.cafe.equipped.tables).toBe('table-oak');
  });

  it('cannot equip items that are not owned', () => {
    expect(reduce(onboarded(), { type: 'equipItem', itemId: 'decor-neon' }).error).toBe('notOwned');
  });
});

describe('achievements', () => {
  it('unlocks First Coffee, Productive Day and Coffee Lover', () => {
    let s = focusSession(onboarded(), 's1', 25, T0);
    expect(s.achievements.firstCoffee).toBeDefined();
    // V1.1: a 25-min session also meets the default 25-min daily goal.
    expect(s.pendingAchievements).toEqual(['firstCoffee', 'goalGetter']);
    s = focusSession(s, 's2', 25, T0 + 30 * MIN);
    s = focusSession(s, 's3', 25, T0 + 60 * MIN);
    expect(s.achievements.productiveDay).toBeDefined();
    for (let i = 4; i <= 10; i++) s = focusSession(s, `s${i}`, 25, T0 + i * DAY);
    expect(s.achievements.coffeeLover).toBeDefined();
    expect(s.achievements.coffeeMaster).toBeUndefined();
  });

  it('unlocks Task Master after 10 tasks', () => {
    let s = onboarded();
    for (let i = 0; i < 10; i++) {
      s = run(s, { type: 'addTask', id: `t${i}`, input: { title: `T${i}`, category: 'personal', priority: 'low', dueDate: null }, now: T0 }, { type: 'toggleTask', id: `t${i}`, now: T0 });
      expect(!!s.achievements.taskMaster).toBe(i === 9);
    }
  });

  it('unlocks Cozy Upgrade on the first purchase', () => {
    const s = run({ ...onboarded(), wallet: { balance: 500, totalEarned: 500, totalSpent: 0 } }, { type: 'buyItem', itemId: 'plant-cactus', txId: 'x', now: T0 });
    expect(s.achievements.cozyUpgrade).toBe(T0);
  });

  it('unlocks On Fire after 7 consecutive days and tracks best streak', () => {
    let s = onboarded();
    for (let d = 0; d < 7; d++) s = focusSession(s, `d${d}`, 25, T0 + d * DAY);
    expect(s.achievements.onFire).toBeDefined();
    expect(s.bestStreak).toBe(7);
  });

  it('unlocks Deep Focus at 10 hours and Coffee Master at 50 sessions', () => {
    let s = onboarded();
    for (let i = 0; i < 10; i++) s = focusSession(s, `h${i}`, 60, T0 + i * 2 * 60 * MIN);
    expect(s.achievements.deepFocus).toBeDefined();
    for (let i = 0; i < 40; i++) s = focusSession(s, `m${i}`, 25, T0 + DAY * 2 + i * 30 * MIN);
    expect(s.achievements.coffeeMaster).toBeDefined();
  });

  it('dismisses queued achievements one by one', () => {
    let s = { ...onboarded(), pendingAchievements: ['firstCoffee', 'cozyUpgrade'] as GameState['pendingAchievements'] };
    s = run(s, { type: 'dismissAchievement' });
    expect(s.pendingAchievements).toEqual(['cozyUpgrade']);
  });
});
