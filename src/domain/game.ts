// Pure game reducer. Every state change goes through `reduce`, which receives the
// current time in the action so it is deterministic and easy to test.

import { CATALOG, STARTER_EQUIPPED, STARTER_OWNED, getItem, isOptionalCategory, lockReason } from './catalog';
import { evaluateAchievements } from './achievements';
import { defaultPet, isValidPet, isValidStyle, optionLocked } from './customize';
import { cafeStage } from './evolution';
import { defaultGoals, goalCelebrations, isValidGoal } from './goals';
import { activeMissions, nextCollectible } from './missions';
import { AD_DAILY_CAP, AD_REWARD_COINS, defaultAds, defaultEntitlements, getPaidItem, hasAccess, isPremium, reconcileEquipped, rewardedLeft, sanitizeEntitlements, sessionCoins } from './monetization';
import { dayKey } from './stats';
import { coinsForMinutes, isValidCustomMinutes, levelFromXp, PRESET_MINUTES, xpForMinutes } from './economy';
import { AUTO_FOCUS_GRACE_MS, CHIMES, DEFAULT_NOTIFY, DEFAULT_TIMER, isValidTime, LIMITS, MODES, nextInCycle, sanitizeNotifyPrefs, sanitizeTimerPrefs } from './timerModes';
import { currentStreak } from './stats';
import { endsAt, createTimer, isFinished, pauseTimer, resumeTimer } from './timer';
import type {
  AvatarStyle,
  CharacterId,
  OptionalCategory,
  PetStyle,
  GameState,
  Locale,
  SessionRecord,
  Settings,
  Task,
  TaskCategory,
  TaskPriority,
  TimerKind,
  TimerMode,
  Entitlements,
} from './types';

export function createInitialState(locale: Locale = 'en-GB', now = Date.now()): GameState {
  return {
    onboarded: false,
    profile: { name: '', cafeName: '', characterId: 'mia', createdAt: now, style: null, pet: defaultPet() },
    settings: { locale, sound: true, notifications: false, theme: 'system', ambient: 'off', ambientVolume: 0.6, timer: { ...DEFAULT_TIMER }, notify: sanitizeNotifyPrefs(DEFAULT_NOTIFY), chime: 'bell', lastMode: 'classic' },
    xp: 0,
    wallet: { balance: 0, totalEarned: 0, totalSpent: 0 },
    transactions: [],
    cafe: { owned: [...STARTER_OWNED], equipped: { ...STARTER_EQUIPPED } },
    tasks: [],
    sessions: [],
    activeTimer: null,
    achievements: {},
    bestStreak: 0,
    pendingReward: null,
    pendingAchievements: [],
    goals: defaultGoals(),
    missions: {},
    collectibles: [],
    stageSeen: 1,
    pendingCelebrations: [],
    entitlements: defaultEntitlements(),
    ads: defaultAds(),
  };
}

export interface TaskInput {
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string | null;
  /** 'HH:MM' on the due date, or null. Ignored without a date. */
  dueTime?: string | null;
}

/** A time only makes sense with a date; invalid values are dropped. */
const cleanDueTime = (date: string | null | undefined, time: string | null | undefined) => (date && isValidTime(time) ? time : null);

export type Action =
  | { type: 'onboard'; name: string; cafeName: string; characterId: CharacterId; locale: Locale; now: number }
  | { type: 'restartOnboarding' }
  | { type: 'updateProfile'; name?: string; cafeName?: string; characterId?: CharacterId }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'startTimer'; id: string; kind: TimerKind; minutes: number; taskId: string | null; mode?: TimerMode; now: number }
  | { type: 'pauseTimer'; now: number }
  | { type: 'resumeTimer'; now: number }
  | { type: 'cancelTimer'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'dismissReward' }
  | { type: 'dismissAchievement' }
  | { type: 'addTask'; id: string; input: TaskInput; now: number }
  | { type: 'updateTask'; id: string; input: Partial<TaskInput> }
  | { type: 'toggleTask'; id: string; now: number }
  | { type: 'deleteTask'; id: string }
  | { type: 'buyItem'; itemId: string; now: number; txId: string }
  | { type: 'equipItem'; itemId: string; now?: number }
  | { type: 'unequipItem'; category: OptionalCategory }
  | { type: 'setGoals'; daily: number; weekly: number; restDays: number[]; now: number }
  | { type: 'claimMission'; key: string; now: number }
  | { type: 'setStyle'; style: AvatarStyle | null; now: number }
  | { type: 'setPet'; pet: PetStyle; now: number }
  | { type: 'dismissCelebration' }
  /** V1.2: purchases confirmed by Google Play (and the verification server). */
  | { type: 'setEntitlements'; entitlements: Entitlements; now: number }
  /** V1.2: the user watched an optional rewarded ad to the end. `rewardId` makes it pay once. */
  | { type: 'adReward'; rewardId: string; now: number };

export type ActionResult = { state: GameState; error?: GameError };

export type GameError =
  | 'insufficientFunds'
  | 'alreadyOwned'
  | 'unknownItem'
  | 'notOwned'
  | 'timerRunning'
  | 'invalidDuration'
  | 'invalidTask'
  | 'locked'
  | 'invalidGoal'
  | 'missionNotReady'
  | 'alreadyClaimed'
  | 'invalidStyle'
  | 'paidItem'
  | 'adLimit';

function isValidTimer(kind: TimerKind, minutes: number): boolean {
  // Breaks are configurable (V1.1) but never pay anything.
  if (kind !== 'focus') return Number.isInteger(minutes) && minutes >= LIMITS.break[0] && minutes <= LIMITS.break[1];
  return (PRESET_MINUTES as readonly number[]).includes(minutes) || isValidCustomMinutes(minutes);
}

const THEMES = ['system', 'light', 'dark'];
const AMBIENTS = ['off', 'cafe', 'rain', 'fireplace', 'forest', 'ocean', 'lofi', 'white'];

/** Keeps settings inside their allowed values (UI bugs or old backups can't store junk). */
export function sanitizeSettings(s: Settings): Settings {
  const v = Number(s.ambientVolume);
  return {
    ...s,
    theme: THEMES.includes(s.theme) ? s.theme : 'system',
    ambient: AMBIENTS.includes(s.ambient) ? s.ambient : 'off',
    ambientVolume: Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.6,
    timer: sanitizeTimerPrefs(s.timer),
    notify: sanitizeNotifyPrefs(s.notify),
    chime: CHIMES.includes(s.chime) ? s.chime : 'bell',
    lastMode: MODES.includes(s.lastMode) ? s.lastMode : 'classic',
  };
}

function cleanTitle(title: string): string {
  return title.trim().slice(0, 120);
}

/**
 * Finalises a finished timer: records the session and, for focus sessions, credits
 * coins/XP exactly once. A session id that already has a record is never paid again.
 */
function completeTimer(state: GameState, now: number): GameState {
  const t = state.activeTimer;
  if (!t) return state;
  const alreadyPaid =
    state.sessions.some((s) => s.id === t.id) || state.transactions.some((tx) => tx.refId === t.id);
  if (alreadyPaid) return { ...state, activeTimer: null };

  const endedAt = t.startedAt + t.pausedTotalMs + t.minutes * 60_000;
  const isFocus = t.kind === 'focus';
  const category = t.taskId ? state.tasks.find((x) => x.id === t.taskId)?.category : undefined;
  const coins = isFocus ? sessionCoins(coinsForMinutes(t.minutes), isPremium(state, now)) : 0;
  const xp = isFocus ? xpForMinutes(t.minutes) : 0;
  const record: SessionRecord = {
    id: t.id,
    kind: t.kind,
    minutes: t.minutes,
    startedAt: t.startedAt,
    endedAt: Math.min(endedAt, now),
    status: 'completed',
    taskId: t.taskId,
    coins,
    xp,
    ...(category ? { category } : {}),
    ...(t.mode ? { mode: t.mode } : {}),
  };

  let next: GameState = { ...state, activeTimer: null, sessions: [...state.sessions, record] };
  if (isFocus) {
    const before = levelFromXp(state.xp).level;
    const after = levelFromXp(state.xp + xp).level;
    next = {
      ...next,
      xp: state.xp + xp,
      wallet: {
        ...state.wallet,
        balance: state.wallet.balance + coins,
        totalEarned: state.wallet.totalEarned + coins,
      },
      transactions:
        coins > 0
          ? [...state.transactions, { id: `tx-${t.id}`, type: 'earn', amount: coins, reason: 'session', refId: t.id, at: now }]
          : state.transactions,
      tasks: t.taskId
        ? state.tasks.map((task) => (task.id === t.taskId ? { ...task, focusMinutes: task.focusMinutes + t.minutes } : task))
        : state.tasks,
      pendingReward: { sessionId: t.id, coins, xp, leveledUpTo: after > before ? after : null },
    };
    next = { ...next, bestStreak: Math.max(next.bestStreak, currentStreak(next.sessions, now, next.goals.restDays)) };
    next = { ...next, pendingCelebrations: [...next.pendingCelebrations, ...goalCelebrations(state, next, now)] };
    next = checkStage(next);
    next = evaluateAchievements(next, now);
  }
  return next;
}

/** Queues a celebration when the café reaches a new stage (each stage only once). */
function checkStage(state: GameState): GameState {
  const stage = cafeStage(state);
  if (stage <= state.stageSeen) return state;
  return { ...state, stageSeen: stage, pendingCelebrations: [...state.pendingCelebrations, { type: 'stage', stage }] };
}

export function reduce(state: GameState, action: Action): ActionResult {
  switch (action.type) {
    case 'onboard': {
      const name = action.name.trim().slice(0, 30);
      const cafeName = action.cafeName.trim().slice(0, 40);
      if (!name || !cafeName) return { state };
      return {
        state: {
          ...state,
          onboarded: true,
          profile: { ...state.profile, name, cafeName, characterId: action.characterId },
          settings: { ...state.settings, locale: action.locale },
        },
      };
    }
    case 'restartOnboarding':
      return { state: { ...state, onboarded: false } };
    case 'updateProfile': {
      const profile = { ...state.profile };
      if (action.name !== undefined && action.name.trim()) profile.name = action.name.trim().slice(0, 30);
      if (action.cafeName !== undefined && action.cafeName.trim()) profile.cafeName = action.cafeName.trim().slice(0, 40);
      // Picking one of the preset baristas replaces any custom look.
      if (action.characterId) {
        profile.characterId = action.characterId;
        profile.style = null;
      }
      return { state: { ...state, profile } };
    }
    case 'updateSettings':
      return { state: { ...state, settings: sanitizeSettings({ ...state.settings, ...action.patch }) } };

    case 'startTimer': {
      if (state.activeTimer) return { state, error: 'timerRunning' };
      if (!isValidTimer(action.kind, action.minutes)) return { state, error: 'invalidDuration' };
      const taskId = action.kind === 'focus' && action.taskId && state.tasks.some((t) => t.id === action.taskId) ? action.taskId : null;
      const mode = action.mode && MODES.includes(action.mode) ? action.mode : 'classic';
      const timer = { ...createTimer(action.id, action.kind, action.minutes, action.now, taskId), mode, cycle: 0 };
      const settings = action.kind === 'focus' ? { ...state.settings, lastMode: mode } : state.settings;
      return { state: { ...state, settings, activeTimer: timer } };
    }
    case 'pauseTimer':
      if (!state.activeTimer) return { state };
      return { state: { ...state, activeTimer: pauseTimer(state.activeTimer, action.now) } };
    case 'resumeTimer':
      if (!state.activeTimer) return { state };
      return { state: { ...state, activeTimer: resumeTimer(state.activeTimer, action.now) } };
    case 'cancelTimer': {
      const t = state.activeTimer;
      if (!t) return { state };
      // Cancelled sessions are logged for history but never rewarded.
      const record: SessionRecord = {
        id: t.id,
        kind: t.kind,
        minutes: t.minutes,
        startedAt: t.startedAt,
        endedAt: action.now,
        status: 'cancelled',
        taskId: t.taskId,
        coins: 0,
        xp: 0,
      };
      return { state: { ...state, activeTimer: null, sessions: [...state.sessions, record] } };
    }
    case 'tick': {
      // Reconcile from timestamps: finish every timer that has ended by `now`, chaining
      // automatic cycle steps from the exact end time of the previous one.
      let s = state;
      for (let guard = 0; guard < 4; guard++) {
        const t = s.activeTimer;
        if (!t || t.pausedAt !== null || !isFinished(t, action.now)) break;
        const end = endsAt(t)!;
        s = completeTimer(s, action.now);
        const step = nextInCycle(t, s.settings.timer);
        if (!step) break;
        // Paid focus never starts unattended: only chain it if the break just ended.
        if (step.kind === 'focus' && action.now - end > AUTO_FOCUS_GRACE_MS) break;
        const chain = (t.chain ?? 0) + 1;
        const root = t.id.split('~')[0];
        const taskId = t.taskId && s.tasks.some((x) => x.id === t.taskId && !x.done) ? t.taskId : null;
        s = {
          ...s,
          activeTimer: {
            ...createTimer(`${root}~${chain}`, step.kind, step.minutes, end, taskId),
            mode: t.mode ?? 'classic',
            cycle: step.cycle,
            chain,
            ...(step.kind !== 'focus' ? { focusLength: t.kind === 'focus' ? t.minutes : t.focusLength } : {}),
          },
        };
      }
      return { state: s };
    }
    case 'dismissReward':
      return { state: { ...state, pendingReward: null } };
    case 'dismissAchievement':
      return { state: { ...state, pendingAchievements: state.pendingAchievements.slice(1) } };

    case 'addTask': {
      const title = cleanTitle(action.input.title);
      if (!title) return { state, error: 'invalidTask' };
      const task: Task = {
        id: action.id,
        title,
        category: action.input.category,
        priority: action.input.priority,
        dueDate: action.input.dueDate || null,
        dueTime: cleanDueTime(action.input.dueDate, action.input.dueTime),
        done: false,
        createdAt: action.now,
        completedAt: null,
        focusMinutes: 0,
      };
      return { state: { ...state, tasks: [task, ...state.tasks] } };
    }
    case 'updateTask': {
      const patch = { ...action.input };
      if (patch.title !== undefined) {
        patch.title = cleanTitle(patch.title);
        if (!patch.title) return { state, error: 'invalidTask' };
      }
      if (patch.dueDate === '') patch.dueDate = null;
      return {
        state: {
          ...state,
          tasks: state.tasks.map((t) => {
            if (t.id !== action.id) return t;
            const merged = { ...t, ...patch };
            return { ...merged, dueTime: cleanDueTime(merged.dueDate, merged.dueTime) };
          }),
        },
      };
    }
    case 'toggleTask': {
      // Completing tasks never pays coins in V1 (prevents create/complete farming).
      const tasks = state.tasks.map((t) =>
        t.id === action.id ? { ...t, done: !t.done, completedAt: t.done ? null : action.now } : t,
      );
      return { state: evaluateAchievements({ ...state, tasks }, action.now) };
    }
    case 'deleteTask': {
      const activeTimer =
        state.activeTimer && state.activeTimer.taskId === action.id ? { ...state.activeTimer, taskId: null } : state.activeTimer;
      return { state: { ...state, activeTimer, tasks: state.tasks.filter((t) => t.id !== action.id) } };
    }

    case 'buyItem': {
      const item = getItem(action.itemId);
      if (!item) return { state, error: 'unknownItem' };
      // Paid items come from Google Play purchases only, never from coins.
      if (getPaidItem(item.id)) return { state, error: 'paidItem' };
      if (state.cafe.owned.includes(item.id)) return { state, error: 'alreadyOwned' };
      if (lockReason(item, { level: levelFromXp(state.xp).level, stage: cafeStage(state), achievements: state.achievements })) return { state, error: 'locked' };
      if (state.wallet.balance < item.price) return { state, error: 'insufficientFunds' };
      const next: GameState = {
        ...state,
        wallet: {
          ...state.wallet,
          balance: state.wallet.balance - item.price,
          totalSpent: state.wallet.totalSpent + item.price,
        },
        transactions: [
          ...state.transactions,
          { id: action.txId, type: 'spend', amount: item.price, reason: 'purchase', refId: item.id, at: action.now },
        ],
        // Buying equips the item straight away; the replaced one stays in the inventory.
        cafe: {
          owned: [...state.cafe.owned, item.id],
          equipped: { ...state.cafe.equipped, [item.category]: item.id },
        },
      };
      return { state: evaluateAchievements(next, action.now) };
    }
    case 'equipItem': {
      const item = getItem(action.itemId);
      if (!item) return { state, error: 'unknownItem' };
      if (!hasAccess(state, item.id, action.now ?? Date.now())) return { state, error: getPaidItem(item.id) ? 'paidItem' : 'notOwned' };
      return { state: { ...state, cafe: { ...state.cafe, equipped: { ...state.cafe.equipped, [item.category]: item.id } } } };
    }
    case 'unequipItem': {
      if (!isOptionalCategory(action.category)) return { state };
      const equipped = { ...state.cafe.equipped };
      delete equipped[action.category];
      return { state: { ...state, cafe: { ...state.cafe, equipped } } };
    }

    case 'setGoals': {
      const restDays = [...new Set(action.restDays)].sort();
      if (!isValidGoal(action.daily, action.weekly, restDays)) return { state, error: 'invalidGoal' };
      const today = dayKey(action.now);
      // Keep the old goal on record for past days, then apply the new one from today.
      const history = state.goals.history.length ? [...state.goals.history] : [{ from: '0000-01-01', daily: state.goals.daily, weekly: state.goals.weekly }];
      const entry = { from: today, daily: action.daily, weekly: action.weekly };
      const idx = history.findIndex((h) => h.from === today);
      if (idx >= 0) history[idx] = entry;
      else history.push(entry);
      return { state: { ...state, goals: { daily: action.daily, weekly: action.weekly, restDays, history: history.slice(-50) } } };
    }

    case 'claimMission': {
      if (state.missions[action.key]) return { state, error: 'alreadyClaimed' };
      const m = activeMissions(state, action.now).find((x) => x.key === action.key);
      if (!m || !m.done) return { state, error: 'missionNotReady' };
      // The transaction refId is the mission key, so a claim can never be paid twice.
      if (state.transactions.some((tx) => tx.reason === 'mission' && tx.refId === action.key)) return { state, error: 'alreadyClaimed' };
      const collectible = m.def.period === 'week' ? nextCollectible(state.collectibles) : null;
      let next: GameState = {
        ...state,
        xp: state.xp + m.def.xp,
        wallet: { ...state.wallet, balance: state.wallet.balance + m.def.coins, totalEarned: state.wallet.totalEarned + m.def.coins },
        transactions: [...state.transactions, { id: `tx-${action.key}`, type: 'earn', amount: m.def.coins, reason: 'mission', refId: action.key, at: action.now }],
        missions: { ...state.missions, [action.key]: action.now },
        collectibles: collectible ? [...state.collectibles, collectible] : state.collectibles,
      };
      next = checkStage(next);
      return { state: evaluateAchievements(next, action.now) };
    }

    case 'setStyle': {
      if (action.style && !isValidStyle(action.style)) return { state, error: 'invalidStyle' };
      if (action.style) {
        const stage = cafeStage(state);
        const st = action.style;
        if (optionLocked('hat', st.hat, stage) || optionLocked('accessory', st.accessory, stage) || optionLocked('hair', st.hair, stage)) return { state, error: 'locked' };
      }
      const next = { ...state, profile: { ...state.profile, style: action.style ? { ...action.style } : null } };
      return { state: evaluateAchievements(next, action.now) };
    }
    case 'setPet': {
      if (!isValidPet(action.pet)) return { state, error: 'invalidStyle' };
      const stage = cafeStage(state);
      const p = action.pet;
      if (optionLocked('bed', p.bed, stage) || optionLocked('petAccessory', p.accessory, stage) || optionLocked('toy', p.toy, stage)) return { state, error: 'locked' };
      return { state: evaluateAchievements({ ...state, profile: { ...state.profile, pet: { ...action.pet } } }, action.now) };
    }
    case 'dismissCelebration':
      return { state: { ...state, pendingCelebrations: state.pendingCelebrations.slice(1) } };

    case 'setEntitlements': {
      const next = { ...state, entitlements: sanitizeEntitlements(action.entitlements) };
      return { state: reconcileEquipped(next, action.now) };
    }
    case 'adReward': {
      if (state.transactions.some((tx) => tx.reason === 'ad' && tx.refId === action.rewardId)) return { state, error: 'alreadyClaimed' };
      if (rewardedLeft(state, action.now) <= 0) return { state, error: 'adLimit' };
      const today = dayKey(action.now);
      const used = state.ads.rewardedDay === today ? state.ads.rewardedCount : 0;
      return {
        state: {
          ...state,
          wallet: { ...state.wallet, balance: state.wallet.balance + AD_REWARD_COINS, totalEarned: state.wallet.totalEarned + AD_REWARD_COINS },
          transactions: [...state.transactions, { id: `tx-${action.rewardId}`, type: 'earn', amount: AD_REWARD_COINS, reason: 'ad', refId: action.rewardId, at: action.now }],
          ads: { ...state.ads, rewardedDay: today, rewardedCount: Math.min(AD_DAILY_CAP, used + 1) },
        },
      };
    }
  }
}

export const ALL_ITEM_IDS = new Set(CATALOG.map((i) => i.id));
