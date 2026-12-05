import v1Backup from '../test/fixtures/backup-v1.json?raw';
import { LOOKS } from '../art/Barista';
import { OBJECT_ART } from '../art/items';
import { DICTIONARIES, translate } from '../i18n';
import { parseBackup } from '../storage/backup';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from '../storage/migrations';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import { monthGrid } from '../screens/Goals';
import { timeLeft } from '../screens/Missions';
import { matches } from '../screens/Shop';
import { ACHIEVEMENTS } from './achievements';
import { CATALOG, CORE_CATEGORIES, OPTIONAL_CATEGORIES, SHOP_CATEGORIES, STARTER_EQUIPPED, getItem, lockReason } from './catalog';
import { PRESET_STYLES, defaultPet, optionLocked } from './customize';
import { cafeStage, nextStage, stageFor } from './evolution';
import { reduce } from './game';
import { dailyGoalDays, goalOn, personalRecords, recentDays, weeklyGoalWeeks } from './goals';
import { activeMissions, COLLECTIBLES, MISSIONS } from './missions';
import { addDays, currentStreak, dayKey, longestStreak } from './stats';
import type { GameState } from './types';

const DAY = 24 * 60 * MIN;
const V1_PRICES: Record<string, number> = {
  'table-oak': 0, 'table-marble': 450, 'table-blue': 700, 'chair-wood': 0, 'chair-armchair': 800, 'chair-velvet': 650, 'plant-sprout': 0,
  'plant-hanging': 350, 'plant-monstera': 500, 'plant-cactus': 200, 'light-bulb': 0, 'light-coffee': 600, 'light-string': 400, 'machine-drip': 0,
  'machine-espresso': 900, 'machine-copper': 1200, 'decor-chalkboard': 0, 'decor-bookshelf': 550, 'decor-painting': 300, 'decor-neon': 750,
  'wall-cream': 0, 'wall-mint': 250, 'wall-brick': 400, 'wall-blue': 350, 'floor-oak': 0, 'floor-checker': 300, 'floor-terracotta': 350,
};
const rich = (s: GameState, coins = 50_000): GameState => ({ ...s, wallet: { balance: coins, totalEarned: coins, totalSpent: 0 } });

describe('shop catalogue (V1.1)', () => {
  it('keeps all 27 original items at their original prices and grows to 60+', () => {
    for (const [id, price] of Object.entries(V1_PRICES)) expect(getItem(id)?.price).toBe(price);
    expect(CATALOG.length).toBeGreaterThanOrEqual(60);
    expect(new Set(CATALOG.map((i) => i.id)).size).toBe(CATALOG.length);
  });

  it('covers all 13 categories, each with original art and names in both languages', () => {
    expect(SHOP_CATEGORIES).toHaveLength(13);
    for (const c of SHOP_CATEGORIES) expect(CATALOG.some((i) => i.category === c)).toBe(true);
    for (const item of CATALOG) {
      if (item.category !== 'walls' && item.category !== 'floors') expect(OBJECT_ART[item.id], item.id).toBeTypeOf('function');
      for (const loc of ['en-GB', 'pt-BR'] as const) expect(translate(loc, `items.${item.id}` as never)).not.toBe(`items.${item.id}`);
    }
  });

  it('never sells anything for real money (no premium items)', () => {
    expect(CATALOG.every((i) => !i.premium)).toBe(true);
  });

  it('locks items by level, stage or achievement and refuses locked purchases', () => {
    const s = rich(onboarded());
    const walnut = getItem('table-walnut')!;
    expect(lockReason(walnut, { level: 1, stage: 1, achievements: {} })).toEqual({ level: 8 });
    expect(lockReason(walnut, { level: 8, stage: 1, achievements: {} })).toBeNull();
    expect(lockReason(getItem('frame-cat')!, { level: 99, stage: 5, achievements: {} })).toEqual({ achievement: 'catLover' });
    const r = reduce(s, { type: 'buyItem', itemId: 'table-walnut', txId: 'tx1', now: T0 });
    expect(r.error).toBe('locked');
    expect(r.state.wallet.balance).toBe(50_000);
  });

  it('optional categories can be emptied; core ones cannot', () => {
    let s = run(rich(onboarded()), { type: 'buyItem', itemId: 'sofa-blue', txId: 't1', now: T0 });
    s = run(s, { type: 'equipItem', itemId: 'sofa-blue' });
    expect(s.cafe.equipped.sofas).toBe('sofa-blue');
    s = run(s, { type: 'unequipItem', category: 'sofas' });
    expect(s.cafe.equipped.sofas).toBeUndefined();
    expect(s.cafe.owned).toContain('sofa-blue');
    const core = reduce(s, { type: 'unequipItem', category: 'tables' as never });
    expect(core.state.cafe.equipped.tables).toBe('table-oak');
  });

  it('starts every café with a rug and a shelf in core slots', () => {
    expect(CORE_CATEGORIES).toEqual(expect.arrayContaining(['rugs', 'shelves']));
    expect(OPTIONAL_CATEGORIES).toEqual(['sofas', 'frames', 'accessories']);
    const s = onboarded();
    expect(s.cafe.equipped).toMatchObject({ rugs: STARTER_EQUIPPED.rugs, shelves: STARTER_EQUIPPED.shelves });
  });

  it('search ignores case and accents', () => {
    expect(matches('Iluminação', 'iluminacao')).toBe(true);
    expect(matches('Cozy Armchair', 'ARM')).toBe(true);
    expect(matches('Oak Table', 'sofa')).toBe(false);
  });
});

describe('schema v3 migration', () => {
  it('migrates a V1.0 backup to v3 without losing anything', () => {
    const s = parseBackup(v1Backup);
    expect(CURRENT_SCHEMA_VERSION).toBeGreaterThanOrEqual(3);
    expect(s.wallet).toEqual({ balance: 155, totalEarned: 955, totalSpent: 800 });
    expect(s.cafe.equipped.chairs).toBe('chair-armchair');
    expect(s.goals).toMatchObject({ daily: 25, weekly: 150, restDays: [] });
    expect(s.missions).toEqual({});
    expect(s.collectibles).toEqual([]);
    expect(s.profile.style).toBeNull();
    expect(s.profile.pet).toEqual(defaultPet());
    expect(s.cafe.owned).toEqual(expect.arrayContaining(['rug-classic', 'shelf-jars']));
    // An existing café is already at its stage: no replayed celebration.
    expect(s.stageSeen).toBe(cafeStage(s));
    expect(s.pendingCelebrations).toEqual([]);
  });

  it('v2 → v3 only adds fields and keeps existing ones', () => {
    const v2 = { ...JSON.parse(JSON.stringify(onboarded())), goals: undefined, missions: undefined };
    delete v2.goals;
    delete v2.missions;
    const out = migrate(v2, 2);
    expect(out.wallet).toEqual(v2.wallet);
    expect(out.missions).toEqual({});
    expect(normalizeState(out).goals.daily).toBe(25);
  });

  it('repairs an invalid custom look or goal instead of crashing', () => {
    const raw = JSON.parse(JSON.stringify(onboarded()));
    raw.profile.style = { skin: 'nope' };
    raw.goals = { daily: -5, weekly: 1, restDays: [9], history: [] };
    const s = normalizeState(raw);
    expect(s.profile.style).toBeNull();
    expect(s.goals.daily).toBe(25);
  });
});

describe('goals', () => {
  it('validates and saves goals, keeping history for past days', () => {
    let s = onboarded();
    expect(reduce(s, { type: 'setGoals', daily: 2, weekly: 100, restDays: [], now: T0 }).error).toBe('invalidGoal');
    expect(reduce(s, { type: 'setGoals', daily: 60, weekly: 300, restDays: [0, 1, 2, 3, 4, 5, 6], now: T0 }).error).toBe('invalidGoal');
    s = run(s, { type: 'setGoals', daily: 60, weekly: 300, restDays: [0], now: T0 + 3 * DAY });
    expect(s.goals).toMatchObject({ daily: 60, weekly: 300, restDays: [0] });
    expect(goalOn(s.goals, dayKey(T0))).toEqual({ daily: 25, weekly: 150 });
    expect(goalOn(s.goals, dayKey(T0 + 3 * DAY))).toEqual({ daily: 60, weekly: 300 });
  });

  it('counts goal days from real sessions and records personal bests', () => {
    let s = focusSession(onboarded(), 'a', 25, T0);
    s = focusSession(s, 'b', 50, T0 + DAY);
    s = focusSession(s, 'c', 10, T0 + 2 * DAY);
    expect(dailyGoalDays(s.sessions, s.goals)).toHaveLength(2);
    expect(personalRecords(s.sessions)).toMatchObject({ bestDayMinutes: 50, longestSession: 50, mostSessionsInDay: 1 });
    expect(recentDays(s.sessions, s.goals, T0 + 2 * DAY, 3).map((d) => d.met)).toEqual([true, true, false]);
    expect(weeklyGoalWeeks(s.sessions, s.goals)).toEqual([]);
  });

  it('queues a daily-goal celebration exactly once', () => {
    let s = focusSession(onboarded(), 'a', 25, T0);
    expect(s.pendingCelebrations.filter((c) => c.type === 'dailyGoal')).toHaveLength(1);
    s = focusSession(s, 'b', 25, T0 + 30 * MIN);
    expect(s.pendingCelebrations.filter((c) => c.type === 'dailyGoal')).toHaveLength(1);
    s = run(s, { type: 'dismissCelebration' });
    expect(s.pendingCelebrations.filter((c) => c.type === 'dailyGoal')).toHaveLength(0);
  });

  it('rest days never break a streak', () => {
    // T0 is a Tuesday. Focus Tue and Thu, rest on Wednesday (3).
    let s = focusSession(onboarded(), 'a', 25, T0);
    s = focusSession(s, 'b', 25, T0 + 2 * DAY);
    expect(currentStreak(s.sessions, T0 + 2 * DAY)).toBe(1);
    const wed = new Date(T0 + DAY).getDay();
    expect(currentStreak(s.sessions, T0 + 2 * DAY, [wed])).toBe(2);
    expect(longestStreak(s.sessions, [wed])).toBe(2);
  });

  it('builds a Monday-first 6-week calendar grid', () => {
    const s = focusSession(onboarded(), 'a', 30, T0);
    const cells = monthGrid(T0, s.sessions, s.goals, T0);
    expect(cells).toHaveLength(42);
    expect(new Date(addDays(T0, 0)).getMonth()).toBe(11);
    expect(cells.find((c) => c.key === dayKey(T0))).toMatchObject({ met: true, minutes: 30, inMonth: true });
    expect(new Date(cells[0].key + 'T12:00').getDay()).toBe(1);
  });
});

describe('missions', () => {
  it('offers 3 daily and 3 weekly missions, the same on every device', () => {
    const s = onboarded();
    const a = activeMissions(s, T0);
    expect(a.filter((m) => m.def.period === 'day')).toHaveLength(3);
    expect(a.filter((m) => m.def.period === 'week')).toHaveLength(3);
    expect(activeMissions(s, T0 + 5 * MIN).map((m) => m.key)).toEqual(a.map((m) => m.key));
    expect(MISSIONS.every((m) => m.coins > 0 && m.coins <= 150)).toBe(true);
  });

  it('pays a completed mission once, and never before it is done', () => {
    let s = onboarded();
    const key = activeMissions(s, T0).find((m) => m.def.id === 'd-session')!.key;
    expect(reduce(s, { type: 'claimMission', key, now: T0 }).error).toBe('missionNotReady');
    s = focusSession(s, 'a', 25, T0);
    const before = s.wallet.balance;
    s = run(s, { type: 'claimMission', key, now: T0 + 30 * MIN });
    expect(s.wallet.balance).toBe(before + 10);
    expect(s.transactions.filter((t) => t.reason === 'mission')).toHaveLength(1);
    expect(reduce(s, { type: 'claimMission', key, now: T0 + 31 * MIN }).error).toBe('alreadyClaimed');
    expect(s.achievements.firstMission).toBeDefined();
    // Yesterday's mission can't be claimed tomorrow.
    expect(reduce(s, { type: 'claimMission', key: key.replace(dayKey(T0), dayKey(T0 - DAY)), now: T0 }).error).toBe('missionNotReady');
  });

  it('tasks only count when they received real focus time (no farming)', () => {
    let s = onboarded();
    for (let i = 0; i < 6; i++) s = run(s, { type: 'addTask', id: `t${i}`, input: { title: `T${i}`, category: 'work', priority: 'low', dueDate: null }, now: T0 }, { type: 'toggleTask', id: `t${i}`, now: T0 });
    const all = activeMissions(s, T0);
    for (const m of all.filter((x) => x.def.id === 'd-taskFocus' || x.def.id === 'w-tasks5')) expect(m.progress).toBe(0);
  });

  it('weekly claims award collectible mugs in order', () => {
    let s = onboarded();
    for (let i = 0; i < 12; i++) s = focusSession(s, `s${i}`, 30, T0 + i * 40 * MIN);
    const done = activeMissions(s, T0 + 9 * 60 * MIN).filter((m) => m.def.period === 'week' && m.done);
    expect(done.length).toBeGreaterThan(0);
    s = run(s, { type: 'claimMission', key: done[0].key, now: T0 + 9 * 60 * MIN });
    expect(s.collectibles).toEqual([COLLECTIBLES[0]]);
    expect(timeLeft(3 * 3_600_000)).toEqual({ unit: 'hours', n: 3 });
    expect(timeLeft(5 * DAY)).toEqual({ unit: 'days', n: 5 });
  });
});

describe('café evolution', () => {
  it('needs both XP level and sessions for each stage', () => {
    expect(stageFor(1, 0)).toBe(1);
    expect(stageFor(3, 4)).toBe(1);
    expect(stageFor(3, 5)).toBe(2);
    expect(stageFor(20, 14)).toBe(2);
    expect(stageFor(15, 70)).toBe(5);
  });

  it('celebrates a new stage once and never removes items', () => {
    let s = onboarded();
    for (let i = 0; i < 6; i++) s = focusSession(s, `s${i}`, 60, T0 + i * DAY);
    expect(cafeStage(s)).toBe(2);
    expect(s.stageSeen).toBe(2);
    expect(s.pendingCelebrations.filter((c) => c.type === 'stage')).toEqual([{ type: 'stage', stage: 2 }]);
    expect(s.achievements.cozyCorner).toBeDefined();
    expect(Object.values(s.cafe.equipped).every((id) => s.cafe.owned.includes(id!))).toBe(true);
    expect(nextStage(s)?.stage.stage).toBe(3);
  });
});

describe('customisation', () => {
  it('the four presets render exactly like V1.0', () => {
    expect(LOOKS.mia).toMatchObject({ skin: '#FFD9BE', hair: '#6B3F26', hat: '#FFC83D', shirt: '#FFF4E6', apron: '#5A6B8C', hairStyle: 'bun', hatStyle: 'beret' });
    expect(LOOKS.leo).toMatchObject({ skin: '#E8B48E', hat: '#1A8CFF', apron: '#6F4E37', hatStyle: 'cap' });
    expect(LOOKS.sol).toMatchObject({ skin: '#9A6343', hairStyle: 'curly', hatStyle: 'headband', apron: '#3E7D5A' });
    expect(LOOKS.kai).toMatchObject({ hair: '#D9773A', hairStyle: 'fluffy', hatStyle: 'beanie', apron: '#7A5AF8' });
  });

  it('saves a valid look, rejects invalid or locked ones, and presets reset it', () => {
    let s = onboarded();
    const look = { ...PRESET_STYLES.mia, hairStyle: 'long' as const, accessory: 'glasses' as const };
    s = run(s, { type: 'setStyle', style: look, now: T0 });
    expect(s.profile.style).toEqual(look);
    expect(s.achievements.stylist).toBeDefined();
    expect(reduce(s, { type: 'setStyle', style: { ...look, skin: 'blue' }, now: T0 }).error).toBe('invalidStyle');
    expect(optionLocked('hat', 'crown', 1)).toBe(5);
    expect(reduce(s, { type: 'setStyle', style: { ...look, hat: 'crown' }, now: T0 }).error).toBe('locked');
    s = run(s, { type: 'updateProfile', characterId: 'leo' });
    expect(s.profile).toMatchObject({ characterId: 'leo', style: null });
  });

  it('dresses up Mocha', () => {
    let s = onboarded();
    s = run(s, { type: 'setPet', pet: { coat: 'black', bed: 'cushion', accessory: 'bow', toy: 'yarn' }, now: T0 });
    expect(s.profile.pet.coat).toBe('black');
    expect(s.achievements.catLover).toBeDefined();
    expect(reduce(s, { type: 'setPet', pet: { ...s.profile.pet, bed: 'box' }, now: T0 }).error).toBe('locked');
  });
});

describe('achievements (V1.1)', () => {
  it('has 25+ achievements, each named, described and translated', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      for (const d of Object.values(DICTIONARIES)) {
        const entry = (d.achievements as Record<string, unknown>)[a.id] as { name: string; desc: string };
        expect(entry?.name, a.id).toBeTruthy();
        expect(entry?.desc, a.id).toBeTruthy();
      }
      expect(a.target).toBeGreaterThan(0);
    }
  });

  it('keeps the original eight', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(ids.slice(0, 8)).toEqual(['firstCoffee', 'productiveDay', 'taskMaster', 'cozyUpgrade', 'onFire', 'coffeeLover', 'deepFocus', 'coffeeMaster']);
  });
});
