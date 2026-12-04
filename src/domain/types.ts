// Core data model for Focus Coffee. Everything persisted lives in GameState.
// Changing these shapes requires bumping CURRENT_SCHEMA_VERSION and adding a migration
// (see src/storage/migrations.ts).

export type Locale = 'pt-BR' | 'en-GB';

export type CharacterId = 'mia' | 'leo' | 'sol' | 'kai';

export type TaskCategory = 'work' | 'study' | 'personal';
export type TaskPriority = 'low' | 'medium' | 'high';

export type ShopCategory =
  | 'tables'
  | 'chairs'
  | 'plants'
  | 'lighting'
  | 'machines'
  | 'decor'
  | 'walls'
  | 'floors';

export type TimerKind = 'focus' | 'shortBreak' | 'longBreak';

export type AchievementId =
  | 'firstCoffee'
  | 'productiveDay'
  | 'taskMaster'
  | 'cozyUpgrade'
  | 'onFire'
  | 'coffeeLover'
  | 'deepFocus'
  | 'coffeeMaster';

export interface Profile {
  name: string;
  cafeName: string;
  characterId: CharacterId;
  createdAt: number;
}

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
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  /** Local date string YYYY-MM-DD, or null when there is no deadline. */
  dueDate: string | null;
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
}

export interface Transaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  /** 'session' for focus rewards, 'purchase' for shop purchases. */
  reason: 'session' | 'purchase';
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
  /** Exactly one equipped item per shop category. */
  equipped: Record<ShopCategory, string>;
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
}
