// Purchase manager: loads prices, runs purchases, verifies them and keeps entitlements in
// sync with Google Play (restore on start-up and when the app returns after a while).
import { distribution, isCommercial } from '../lib/distribution';
import { useSyncExternalStore } from 'react';
import { PACK_IDS, SUBSCRIPTION_ID } from '../domain/monetization';
import type { Entitlements, GameState } from '../domain/types';
import { isNative } from '../lib/platform';
import { Billing, RESPONSE, type PlayProduct } from './billing';
import { buildEntitlements, mergePurchase, PENDING, PURCHASED, type PlayPurchase, type PurchasePolicy, type Verification } from './entitlements';
import { apiBase, verifyWithServer } from './verifyClient';

export type StoreMessage = 'thanks' | 'pending' | 'error' | 'cancelled' | 'restored' | 'nothing' | 'unavailable' | 'verifying' | 'unverified';

export interface StoreState {
  native: boolean;
  status: 'web' | 'loading' | 'ready' | 'unavailable';
  products: Record<string, PlayProduct>;
  busy: string | null;
  message: StoreMessage | null;
  /** Product of the last successful purchase (with message 'thanks'), for the confirmation pop-up. */
  purchased: string | null;
}

let state: StoreState = { native: false, status: 'web', products: {}, busy: null, message: null, purchased: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<StoreState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export function useStore(): StoreState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}
export const clearStoreMessage = () => set({ message: null, purchased: null });

interface Hooks {
  getState: () => GameState | null;
  apply: (e: Entitlements) => void;
}
let hooks: Hooks | null = null;
let lastRestore = 0;

/** Stable, anonymous id for this install (helps Google Play detect fraud; contains no personal data). */
async function accountId(): Promise<string | undefined> {
  try {
    let id = localStorage.getItem('fc-install-id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('fc-install-id', id);
    }
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
    return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 64);
  } catch {
    return undefined;
  }
}

/** Commercial builds (Google Play) never unlock without server proof; test APKs may (see entitlements.ts). */
let policy: PurchasePolicy = 'commercial';
export const purchasePolicy = () => policy;

async function verify(p: PlayPurchase): Promise<Verification> {
  const v = await verifyWithServer(p);
  // Google refunds purchases that are not acknowledged within 3 days. The server acknowledges
  // genuine purchases. Test builds also acknowledge on the device so a missing server never costs
  // a tester their purchase. Commercial builds acknowledge only what the server confirmed: an
  // unconfirmed purchase is retried on the next start-up and, if it can never be confirmed, Google
  // refunds it. Rejected purchases are never acknowledged.
  const ok = 'valid' in v ? v.valid : policy === 'test';
  if (!p.acknowledged && ok) await Billing.acknowledge({ purchaseToken: p.purchaseToken }).catch(() => undefined);
  return v;
}

async function onPurchasesUpdated(e: { responseCode: number; purchases: PlayPurchase[] }) {
  if (!hooks) return;
  if (e.responseCode === RESPONSE.USER_CANCELED) return set({ busy: null, message: 'cancelled' });
  if (e.responseCode === RESPONSE.ITEM_ALREADY_OWNED) return void restore(false);
  if (e.responseCode !== RESPONSE.OK) return set({ busy: null, message: 'error' });
  for (const p of e.purchases) {
    if (p.purchaseState === PENDING) {
      set({ busy: null, message: 'pending' });
      continue;
    }
    if (p.purchaseState !== PURCHASED) continue;
    set({ message: 'verifying' });
    const v = await verify(p);
    const current = hooks.getState();
    if (!current) continue;
    hooks.apply(mergePurchase(current.entitlements, p, v, Date.now(), current.entitlements, policy));
    const granted = 'valid' in v ? v.valid : policy === 'test';
    const message: StoreMessage = granted ? 'thanks' : 'valid' in v ? 'error' : 'unverified';
    set({ busy: null, message, purchased: granted ? (p.productIds[0] ?? null) : null });
  }
}

export async function initMonetization(h: Hooks): Promise<void> {
  hooks = h;
  if (!isNative()) return;
  const d = await distribution();
  policy = isCommercial(d.channel) ? 'commercial' : 'test';
  set({ native: true, status: 'loading' });
  // Commercial build without the verification server: real purchases stay unavailable (nothing
  // could be confirmed). Purchases already verified on this device are still restored below.
  const serverReady = !!apiBase();
  try {
    await Billing.addListener('purchasesUpdated', (e) => void onPurchasesUpdated(e));
    const { products } = await Billing.getProducts({ subscriptionId: SUBSCRIPTION_ID, inappIds: PACK_IDS });
    set({ status: policy === 'commercial' && !serverReady ? 'unavailable' : 'ready', products: Object.fromEntries(products.map((p) => [p.productId, p])) });
  } catch {
    set({ status: 'unavailable' });
  }
  await restore(true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastRestore > 60 * 60_000) void restore(true);
  });
}

/** Re-reads purchases from Google Play (authoritative: expired or refunded items are removed). */
export async function restore(silent: boolean): Promise<void> {
  if (!hooks || !isNative()) return;
  lastRestore = Date.now();
  if (!silent) set({ busy: 'restore' });
  try {
    const q = await Billing.queryPurchases();
    if (!q.ok) {
      if (!silent) set({ busy: null, message: 'unavailable' });
      return;
    }
    const results = new Map<string, Verification>();
    await Promise.all(q.purchases.filter((p) => p.purchaseState === PURCHASED).map(async (p) => results.set(p.purchaseToken, await verify(p))));
    const prev = hooks.getState()?.entitlements;
    const ent = buildEntitlements(q.purchases, (p) => results.get(p.purchaseToken) ?? { error: 'network' }, Date.now(), prev, policy);
    // Keep the known plan name when Google Play is the only source (server not configured yet).
    if (prev && ent.premium.active && !ent.premium.plan) ent.premium.plan = prev.premium.plan;
    hooks.apply(ent);
    if (!silent) set({ busy: null, message: q.purchases.some((p) => p.purchaseState === PURCHASED) ? 'restored' : 'nothing' });
  } catch {
    if (!silent) set({ busy: null, message: 'unavailable' });
  }
}

export async function purchase(productId: string, offerToken?: string): Promise<void> {
  if (!isNative() || state.status !== 'ready') return set({ message: 'unavailable' });
  set({ busy: productId, message: null });
  try {
    const r = await Billing.purchase({ productId, offerToken, accountId: await accountId() });
    // The result arrives through `purchasesUpdated`; only a launch failure is handled here.
    if (r.responseCode !== RESPONSE.OK && r.responseCode !== RESPONSE.USER_CANCELED) set({ busy: null, message: r.responseCode === RESPONSE.ITEM_ALREADY_OWNED ? 'restored' : 'error' });
    if (r.responseCode === RESPONSE.USER_CANCELED) set({ busy: null });
  } catch {
    set({ busy: null, message: 'unavailable' });
  }
}

export function manageSubscription(): void {
  if (isNative()) void Billing.manageSubscriptions({ productId: SUBSCRIPTION_ID }).catch(() => undefined);
}

/** Price label of a subscription base plan ("monthly" / "yearly"), with its offer token. */
export function planOffer(products: Record<string, PlayProduct>, plan: 'monthly' | 'yearly') {
  const sub = products[SUBSCRIPTION_ID];
  const offers = sub?.offers.filter((o) => o.basePlanId === plan) ?? [];
  // Prefer an offer with a free trial / intro price, then the plain base plan.
  const offer = offers.find((o) => o.offerId) ?? offers[0];
  if (!offer) return null;
  const phases = offer.phases;
  const recurring = phases[phases.length - 1];
  const trial = phases.find((p) => p.priceMicros === 0);
  return { offerToken: offer.offerToken, price: recurring?.price ?? '', trial: trial?.period ?? null, micros: recurring?.priceMicros ?? 0 };
}
