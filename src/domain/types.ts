// Core data model for Focus Coffee. Everything persisted lives in GameState.
// Changing these shapes requires bumping CURRENT_SCHEMA_VERSION and adding a migration
// (see src/storage/migrations.ts).

export type Locale = 'pt-BR' | 'en-GB';

export type CharacterId = 'mia' | 'leo' | 'sol' | 'kai';

export type TaskCategory = 'work' | 'study' | 'personal';
export type TaskPriority = 'low' | 'medium' | 'high';

export type CoreCategory = 'tables' | 'chairs' | 'plants' | 'lighting' | 'machines' | 'decor' | 'walls' | 'floors' | 'rugs' | 'shelves';
/** Categories that may be left empty (nothing equipped). Since schema v3. */
export type OptionalCategory = 'sofas' | 'frames' | 'accessories';
export type ShopCategory = CoreCategory | OptionalCategory;

/** One equipped item per core category; optional categories may be empty. */
export type Equipped = Record<CoreCategory, string> & Partial<Record<OptionalCategory, string>>;

export type TimerKind = 'focus' | 'shortBreak' | 'longBreak';
export type TimerMode = 'classic' | 'pomodoro' | 'deep' | 'custom';

export type AchievementId =
  | 'firstCoffee'
  | 'productiveDay'
  | 'taskMaster'
  | 'cozyUpgrade'
  | 'onFire'
  | 'coffeeLover'
  | 'deepFocus'
  | 'coffeeMaster'
  // V1.1
  | 'marathon'
  | 'fiftyHours'
  | 'goalGetter'
  | 'goalStreak'
  | 'weeklyWin'
  | 'twoWeeks'
  | 'monthStreak'
  | 'cozyCorner'
  | 'coffeeHouse'
  | 'premiumCafe'
  | 'dreamCoffee'
  | 'collector'
  | 'designer'
  | 'stylist'
  | 'catLover'
  | 'firstMission'
  | 'missionPro'
  | 'taskLegend'
  | 'earlyBird'
  | 'nightOwl'
  | 'bigSpender';

export type HairStyle = 'bun' | 'short' | 'curly' | 'fluffy' | 'long' | 'pony';
export type HatStyle = 'beret' | 'cap' | 'headband' | 'beanie' | 'none' | 'bow' | 'crown';
export type FaceAccessory = 'none' | 'glasses' | 'roundGlasses' | 'freckles' | 'earrings' | 'headphones';
export type Expression = 'happy' | 'smile' | 'wink' | 'sleepy';

/** Barista customisation. Colour fields are keys of the palettes in art/Barista. */
export interface AvatarStyle {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  hat: HatStyle;
  hatColor: string;
  outfit: string;
  apron: string;
  accessory: FaceAccessory;
  expression: Expression;
}

export type CatCoat = 'calico' | 'ginger' | 'black' | 'grey' | 'cream' | 'tuxedo';
export interface PetStyle {
  coat: CatCoat;
  bed: 'none' | 'cushion' | 'basket' | 'box';
  accessory: 'none' | 'bow' | 'bell' | 'scarf';
  toy: 'none' | 'yarn' | 'mouse' | 'fish';
}

export interface Profile {
  name: string;
  cafeName: string;
  characterId: CharacterId;
  createdAt: number;
  /** Custom look; null = the preset look of `characterId`. Since schema v3. */
  style: AvatarStyle | null;
  /** Mocha the cat. Since schema v3. */
  pet: PetStyle;
}

/** Daily/weekly focus goals. Since schema v3. */
export interface GoalSettings {
  /** Minutes per day. */
  daily: number;
  /** Minutes per week (Monday–Sunday). */
  weekly: number;
  /** Weekdays (0 = Sunday … 6 = Saturday) that are rest days: they never break a streak. */
  restDays: number[];
  /** Goal values over time so past days are judged by the goal that applied then. */
  history: { from: string; daily: number; weekly: number }[];
}

export type Celebration =
  | { type: 'dailyGoal'; day: string }
  | { type: 'weeklyGoal'; week: string }
  | { type: 'stage'; stage: number };

export type ThemePref = 'system' | 'light' | 'dark';

/** Ambient sound beds generated on the device (see src/lib/ambient). */
export type AmbientId = 'off' | 'cafe' | 'rain' | 'fireplace' | 'forest' | 'ocean' | 'lofi' | 'white';

export interface Settings {
  locale: Locale;
  sound: boolean;
  notifications: boolean;
  /** Since schema v2. */
  theme: ThemePref;
  /** Preferred ambient sound ('off' = silent). Since schema v2. */
  ambient: AmbientId;
  /** Ambient volume, 0–1, independent from the effects chime. Since schema v2. */
  ambientVolume: number;
  /** V1.1 (schema v3): timer intervals, notification choices and completion sound. */
  timer: import('./timerModes').TimerPrefs;
  notify: import('./timerModes').NotifyPrefs;
  chime: import('./timerModes').ChimeId;
  lastMode: TimerMode;
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  /** Local date string YYYY-MM-DD, or null when there is no deadline. */
  dueDate: string | null;
  /** Optional local time 'HH:MM' on the due date (V1.2.1): enables a reminder. Only kept with a date. */
  dueTime?: string | null;
  done: boolean;
  createdAt: number;
  completedAt: number | null;
  /** Total focused minutes credited to this task by completed sessions. */
  focusMinutes: number;
}

/** A running (or paused) timer. Stored with absolute timestamps so it survives reloads. */
export interface ActiveTimer {
  id: string;
  kind: TimerKind;
  /** Planned length in whole minutes. */
  minutes: number;
  /** Epoch ms when the timer was started. */
  startedAt: number;
  /** Epoch ms when the current pause began, or null if running. */
  pausedAt: number | null;
  /** Total ms spent paused in previous (already resumed) pauses. */
  pausedTotalMs: number;
  taskId: string | null;
  /** V1.1: timer mode and position in an automatic cycle (all optional for old data). */
  mode?: TimerMode;
  /** Focus sessions completed in the current cycle before this timer. */
  cycle?: number;
  /** For breaks: the focus length to resume with. */
  focusLength?: number;
  /** Links the timers of one automatic cycle (ids are `${root}~${n}`). */
  chain?: number;
}

export interface SessionRecord {
  id: string;
  kind: TimerKind;
  minutes: number;
  startedAt: number;
  endedAt: number;
  status: 'completed' | 'cancelled';
  taskId: string | null;
  coins: number;
  xp: number;
  /** Category of the linked task when the session ended (kept even if the task is deleted). Since v3. */
  category?: TaskCategory;
  /** Timer mode the session ran in. Since v4. */
  mode?: TimerMode;
}

export interface Transaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  /** 'session' for focus rewards, 'purchase' for shop purchases, 'mission' for claimed missions,
   *  'ad' for an optional rewarded ad (V1.2). */
  reason: 'session' | 'purchase' | 'mission' | 'ad';
  /** Session id or item id this transaction belongs to. Used to block duplicates. */
  refId: string;
  at: number;
}

export interface Wallet {
  balance: number;
  totalEarned: number;
  totalSpent: number;
}

export interface Cafe {
  owned: string[];
  /** Exactly one equipped item per core category; optional ones may be empty. */
  equipped: Equipped;
}

export interface RewardNotice {
  sessionId: string;
  coins: number;
  xp: number;
  leveledUpTo: number | null;
}

export interface GameState {
  onboarded: boolean;
  profile: Profile;
  settings: Settings;
  xp: number;
  wallet: Wallet;
  transactions: Transaction[];
  cafe: Cafe;
  tasks: Task[];
  sessions: SessionRecord[];
  activeTimer: ActiveTimer | null;
  achievements: Partial<Record<AchievementId, number>>;
  bestStreak: number;
  /** UI queues; persisted so a reward earned while the app was closed is still shown. */
  pendingReward: RewardNotice | null;
  pendingAchievements: AchievementId[];
  /** Since schema v3. */
  goals: GoalSettings;
  /** Claimed missions: mission key → claim time. Since schema v3. */
  missions: Record<string, number>;
  /** Collectible mugs earned from weekly missions. Since schema v3. */
  collectibles: string[];
  /** Highest café stage already celebrated. Since schema v3. */
  stageSeen: number;
  pendingCelebrations: Celebration[];
  /** Google Play purchases confirmed for this device. Since schema v4 (V1.2). Never imported from backups. */
  entitlements: Entitlements;
  /** Rewarded-video daily counter. Since schema v4. */
  ads: AdState;
}

export type PackId = 'pack_japanese' | 'pack_london' | 'pack_christmas' | 'pack_luxury';
export type PremiumPlan = 'monthly' | 'yearly';

export interface Entitlements {
  premium: {
    active: boolean;
    plan: PremiumPlan | null;
    /** Expiry reported by Google Play (epoch ms), or null when unknown. */
    until: number | null;
    autoRenewing: boolean;
  };
  packs: PackId[];
  /** Products granted before the server could confirm them (offline / server not configured). */
  provisional: string[];
  /** Last successful check with Google Play / the verification server. */
  checkedAt: number | null;
}

export interface AdState {
  /** Day (YYYY-MM-DD) the rewarded counter refers to. */
  rewardedDay: string;
  rewardedCount: number;
}
