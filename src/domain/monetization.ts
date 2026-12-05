// V1.2 monetisation rules (pure, unit-tested). Google Play is the source of truth for
// purchases; this module only decides what an entitlement unlocks and when the optional
// rewarded video may be offered (the app has no other ad format).
// Nothing that was free in V1.1 becomes paid: paid content is new content only.
import { STARTER_EQUIPPED, isOptionalCategory, registerPaidItems, type ShopItem } from './catalog';
import { dayKey } from './stats';
import type { AdState, Entitlements, GameState, PackId, PremiumPlan } from './types';

/** Google Play product ids (must match the Play Console exactly). */
export const SUBSCRIPTION_ID = 'premium';
export const PREMIUM_PLANS: PremiumPlan[] = ['monthly', 'yearly'];
export const PACK_IDS: PackId[] = ['pack_japanese', 'pack_london', 'pack_christmas', 'pack_luxury'];

/** Premium adds 10% to the coins of every completed focus session (rounded down). Breaks pay nothing. */
export const PREMIUM_COIN_BONUS = 0.1;
/** Optional rewarded video: the only ad format. Never shown to Premium users or during a focus session. */
export const AD_REWARD_COINS = 25;
export const AD_DAILY_CAP = 5;

/**
 * Reference prices (GBP) that must match the Play Console. The app always shows the localised
 * price Google Play returns; these are only shown, marked as reference, when Play has no price
 * (web, or products not created yet).
 */
export const REFERENCE_PRICES_GBP: Record<'monthly' | 'yearly' | PackId, number> = {
  monthly: 2.99,
  yearly: 24.99,
  pack_japanese: 1.99,
  pack_london: 1.99,
  pack_christmas: 1.99,
  pack_luxury: 2.99,
};

export interface PackInfo {
  id: PackId;
  items: string[];
  /** Accent colour for the pack card. */
  color: string;
}

/** Items sold for real money. They are not part of the coin catalogue (CATALOG). */
export const PAID_ITEMS: (ShopItem & { paid: PackId | 'premium' })[] = [
  // Japanese Coffee
  { id: 'table-sakura', category: 'tables', price: 0, paid: 'pack_japanese' },
  { id: 'plant-sakura', category: 'plants', price: 0, paid: 'pack_japanese' },
  { id: 'light-sakura', category: 'lighting', price: 0, paid: 'pack_japanese' },
  { id: 'wall-sakura', category: 'walls', price: 0, paid: 'pack_japanese' },
  { id: 'rug-sakura', category: 'rugs', price: 0, paid: 'pack_japanese' },
  // London Coffee
  { id: 'wall-london', category: 'walls', price: 0, paid: 'pack_london' },
  { id: 'light-gaslamp', category: 'lighting', price: 0, paid: 'pack_london' },
  { id: 'acc-teaset', category: 'accessories', price: 0, paid: 'pack_london' },
  { id: 'frame-clocktower', category: 'frames', price: 0, paid: 'pack_london' },
  { id: 'decor-umbrellas', category: 'decor', price: 0, paid: 'pack_london' },
  // Christmas Coffee
  { id: 'decor-fireplace', category: 'decor', price: 0, paid: 'pack_christmas' },
  { id: 'plant-pine', category: 'plants', price: 0, paid: 'pack_christmas' },
  { id: 'light-icicle', category: 'lighting', price: 0, paid: 'pack_christmas' },
  { id: 'wall-winter', category: 'walls', price: 0, paid: 'pack_christmas' },
  { id: 'sofa-plaid', category: 'sofas', price: 0, paid: 'pack_christmas' },
  // Luxury Coffee
  { id: 'machine-gold', category: 'machines', price: 0, paid: 'pack_luxury' },
  { id: 'chair-royal', category: 'chairs', price: 0, paid: 'pack_luxury' },
  { id: 'table-crystal', category: 'tables', price: 0, paid: 'pack_luxury' },
  { id: 'floor-goldmarble', category: 'floors', price: 0, paid: 'pack_luxury' },
  { id: 'acc-goldcat', category: 'accessories', price: 0, paid: 'pack_luxury' },
  // Premium subscribers: the Starlight collection
  { id: 'wall-galaxy', category: 'walls', price: 0, paid: 'premium' },
  { id: 'floor-moon', category: 'floors', price: 0, paid: 'premium' },
  { id: 'light-planets', category: 'lighting', price: 0, paid: 'premium' },
  { id: 'acc-telescope', category: 'accessories', price: 0, paid: 'premium' },
  { id: 'frame-constellation', category: 'frames', price: 0, paid: 'premium' },
];

const packItems = (id: PackId) => PAID_ITEMS.filter((i) => i.paid === id).map((i) => i.id);
export const PACKS: PackInfo[] = [
  { id: 'pack_japanese', items: packItems('pack_japanese'), color: '#FF9AB8' },
  { id: 'pack_london', items: packItems('pack_london'), color: '#B5553C' },
  { id: 'pack_christmas', items: packItems('pack_christmas'), color: '#2E8B57' },
  { id: 'pack_luxury', items: packItems('pack_luxury'), color: '#C9A227' },
];
export const PREMIUM_ITEMS = PAID_ITEMS.filter((i) => i.paid === 'premium').map((i) => i.id);

const PAID_BY_ID = new Map(PAID_ITEMS.map((i) => [i.id, i]));
export const getPaidItem = (id: string) => PAID_BY_ID.get(id);
export const isPackId = (v: unknown): v is PackId => typeof v === 'string' && (PACK_IDS as string[]).includes(v);

export function defaultEntitlements(): Entitlements {
  return { premium: { active: false, plan: null, until: null, autoRenewing: false }, packs: [], provisional: [], checkedAt: null };
}
export function defaultAds(): AdState {
  return { rewardedDay: '', rewardedCount: 0 };
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Repairs entitlement data of unknown shape (storage, plugin results). */
export function sanitizeEntitlements(raw: unknown): Entitlements {
  const d = defaultEntitlements();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Entitlements>;
  const p = (r.premium ?? {}) as Partial<Entitlements['premium']>;
  return {
    premium: {
      active: p.active === true,
      plan: p.plan === 'monthly' || p.plan === 'yearly' ? p.plan : null,
      until: typeof p.until === 'number' && Number.isFinite(p.until) ? p.until : null,
      autoRenewing: p.autoRenewing === true,
    },
    packs: Array.isArray(r.packs) ? [...new Set(r.packs.filter(isPackId))] : [],
    provisional: Array.isArray(r.provisional) ? r.provisional.filter((x): x is string => typeof x === 'string').slice(0, 10) : [],
    checkedAt: typeof r.checkedAt === 'number' ? r.checkedAt : null,
  };
}

export function sanitizeAds(raw: unknown): AdState {
  const d = defaultAds();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<AdState>;
  return {
    rewardedDay: typeof r.rewardedDay === 'string' ? r.rewardedDay : '',
    rewardedCount: Math.max(0, Math.floor(num(r.rewardedCount, 0))),
  };
}

/** Premium is active while Google Play says so and the known expiry (if any) has not passed. */
export function isPremium(state: Pick<GameState, 'entitlements'>, now: number): boolean {
  const p = state.entitlements.premium;
  return p.active && (p.until === null || p.until > now);
}

export function ownsPack(state: Pick<GameState, 'entitlements'>, pack: PackId): boolean {
  return state.entitlements.packs.includes(pack);
}

/** Whether the player may use an item: coin items need to be owned, paid items need the entitlement. */
export function hasAccess(state: GameState, itemId: string, now: number): boolean {
  const paid = getPaidItem(itemId);
  if (!paid) return state.cafe.owned.includes(itemId);
  return paid.paid === 'premium' ? isPremium(state, now) : ownsPack(state, paid.paid);
}

/** Every item the player can equip right now (inventory view). */
export function accessibleItems(state: GameState, now: number): string[] {
  return [...state.cafe.owned, ...PAID_ITEMS.filter((i) => hasAccess(state, i.id, now)).map((i) => i.id)];
}

/** Puts back the starter item (or empties optional slots) wherever a paid item is no longer available. */
export function reconcileEquipped(state: GameState, now: number): GameState {
  let changed = false;
  const equipped = { ...state.cafe.equipped };
  for (const [cat, id] of Object.entries(equipped) as [keyof typeof equipped, string][]) {
    if (!id || !getPaidItem(id) || hasAccess(state, id, now)) continue;
    changed = true;
    if (isOptionalCategory(cat)) delete equipped[cat];
    else equipped[cat] = STARTER_EQUIPPED[cat];
  }
  return changed ? { ...state, cafe: { ...state.cafe, equipped } } : state;
}

/** Coins for a session, with the Premium bonus (+10%, rounded down). */
export function sessionCoins(base: number, premium: boolean): number {
  return premium ? base + Math.floor(base * PREMIUM_COIN_BONUS) : base;
}

/** True while a focus session is running or paused: no ad may be offered or shown then. */
export function inFocus(state: Pick<GameState, 'activeTimer'>): boolean {
  return state.activeTimer?.kind === 'focus';
}

/** How many optional rewarded ads are left today (none for Premium, none during focus). */
export function rewardedLeft(state: GameState, now: number): number {
  if (isPremium(state, now) || inFocus(state)) return 0;
  const used = state.ads.rewardedDay === dayKey(now) ? state.ads.rewardedCount : 0;
  return Math.max(0, AD_DAILY_CAP - used);
}

registerPaidItems(PAID_ITEMS);
