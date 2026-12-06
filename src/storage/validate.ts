// Structural validation for data coming from outside the running app
// (backup files, IndexedDB records written by another version).

const LOCALES = ['pt-BR', 'en-GB'];
const CHARACTERS = ['mia', 'leo', 'sol', 'kai'];
const CATEGORIES = ['work', 'study', 'personal'];
const PRIORITIES = ['low', 'medium', 'high'];
const KINDS = ['focus', 'shortBreak', 'longBreak'];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNonNegInt = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 0;
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

export class ValidationError extends Error {
  constructor(public path: string) {
    super(`Invalid field: ${path}`);
  }
}

function req(cond: boolean, path: string): void {
  if (!cond) throw new ValidationError(path);
}

/** Throws ValidationError if `s` is not a structurally valid GameState (schema v1). */
export function validateState(s: unknown): void {
  req(isObj(s), 'state');
  const st = s as Obj;
  req(isBool(st.onboarded), 'onboarded');

  req(isObj(st.profile), 'profile');
  const p = st.profile as Obj;
  req(isStr(p.name) && p.name.length <= 60, 'profile.name');
  req(isStr(p.cafeName) && p.cafeName.length <= 80, 'profile.cafeName');
  req(CHARACTERS.includes(p.characterId as string), 'profile.characterId');

  req(isObj(st.settings), 'settings');
  const se = st.settings as Obj;
  req(LOCALES.includes(se.locale as string), 'settings.locale');
  req(isBool(se.sound) && isBool(se.notifications), 'settings');
  // v2 fields are optional here (filled in by migrations/normalizeState) but must be sane if present.
  req(se.theme === undefined || ['system', 'light', 'dark'].includes(se.theme as string), 'settings.theme');
  req(se.ambient === undefined || isStr(se.ambient), 'settings.ambient');
  req(se.ambientVolume === undefined || isNum(se.ambientVolume), 'settings.ambientVolume');

  req(isNonNegInt(st.xp), 'xp');
  req(isObj(st.wallet), 'wallet');
  const w = st.wallet as Obj;
  req(isNonNegInt(w.balance) && isNonNegInt(w.totalEarned) && isNonNegInt(w.totalSpent), 'wallet');

  req(Array.isArray(st.transactions), 'transactions');
  for (const tx of st.transactions as Obj[]) {
    req(isObj(tx) && isStr(tx.id) && isStr(tx.refId) && isNonNegInt(tx.amount) && isNum(tx.at), 'transactions[]');
    req(tx.type === 'earn' || tx.type === 'spend', 'transactions[].type');
  }

  req(isObj(st.cafe), 'cafe');
  const c = st.cafe as Obj;
  req(Array.isArray(c.owned) && (c.owned as unknown[]).every(isStr), 'cafe.owned');
  req(isObj(c.equipped) && Object.values(c.equipped as Obj).every(isStr), 'cafe.equipped');

  req(Array.isArray(st.tasks), 'tasks');
  for (const t of st.tasks as Obj[]) {
    req(isObj(t) && isStr(t.id) && isStr(t.title) && t.title.length <= 200, 'tasks[]');
    req(CATEGORIES.includes(t.category as string), 'tasks[].category');
    req(PRIORITIES.includes(t.priority as string), 'tasks[].priority');
    req(isBool(t.done) && isNum(t.createdAt), 'tasks[]');
    req(t.dueDate === null || t.dueDate === undefined || (isStr(t.dueDate) && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)), 'tasks[].dueDate');
    req(t.dueTime === null || t.dueTime === undefined || isStr(t.dueTime), 'tasks[].dueTime');
  }

  req(Array.isArray(st.sessions), 'sessions');
  const ids = new Set<string>();
  for (const x of st.sessions as Obj[]) {
    req(isObj(x) && isStr(x.id) && KINDS.includes(x.kind as string), 'sessions[]');
    req(isNonNegInt(x.minutes) && isNum(x.startedAt) && isNum(x.endedAt), 'sessions[]');
    req(x.status === 'completed' || x.status === 'cancelled', 'sessions[].status');
    req(isNonNegInt(x.coins) && isNonNegInt(x.xp), 'sessions[]');
    req(!ids.has(x.id as string), 'sessions[].id duplicate');
    ids.add(x.id as string);
  }

  if (st.activeTimer !== null && st.activeTimer !== undefined) {
    const a = st.activeTimer as Obj;
    req(isObj(a) && isStr(a.id) && KINDS.includes(a.kind as string), 'activeTimer');
    req(isNonNegInt(a.minutes) && isNum(a.startedAt) && isNum(a.pausedTotalMs), 'activeTimer');
    req(a.pausedAt === null || isNum(a.pausedAt), 'activeTimer.pausedAt');
  }

  req(isObj(st.achievements) && Object.values(st.achievements as Obj).every(isNum), 'achievements');
  req(isNonNegInt(st.bestStreak), 'bestStreak');

  // v3 fields (optional so older data still validates; normalizeState fills defaults).
  if (st.goals !== undefined) {
    const g = st.goals as Obj;
    req(isObj(g) && isNum(g.daily) && isNum(g.weekly) && Array.isArray(g.restDays), 'goals');
    req(g.history === undefined || Array.isArray(g.history), 'goals.history');
  }
  req(st.missions === undefined || (isObj(st.missions) && Object.values(st.missions as Obj).every(isNum)), 'missions');
  req(st.collectibles === undefined || (Array.isArray(st.collectibles) && (st.collectibles as unknown[]).every(isStr)), 'collectibles');
  req(p.style === undefined || p.style === null || isObj(p.style), 'profile.style');
  req(p.pet === undefined || isObj(p.pet), 'profile.pet');
}
