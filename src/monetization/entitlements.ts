// Pure: turns Google Play purchases (+ server verification) into entitlements.
import { defaultEntitlements, isPackId, SUBSCRIPTION_ID } from '../domain/monetization';
import type { Entitlements } from '../domain/types';
import type { VerifyResult } from '../server/verify';

export const PURCHASED = 1;
export const PENDING = 2;

export interface PlayPurchase {
  productIds: string[];
  purchaseToken: string;
  purchaseState: number;
  acknowledged: boolean;
  autoRenewing: boolean;
  purchaseTime: number;
  orderId?: string;
}

/** Server answer, or why there is none. Without an answer a purchase is granted provisionally. */
export type Verification = VerifyResult | { error: 'not_configured' | 'network' | 'upstream' };

export const purchaseType = (p: PlayPurchase): 'subs' | 'inapp' => (p.productIds.includes(SUBSCRIPTION_ID) ? 'subs' : 'inapp');

/** How long a purchase may stay unlocked without a server answer before it must be checked again. */
export const PROVISIONAL_MS = 3 * 86_400_000;

/**
 * Applies one purchase to the entitlements. Rejected purchases unlock nothing.
 * Without a server answer (server not set up, unreachable or failing):
 *  - what this device had already verified with the server (`previous`, not provisional) is kept,
 *    Premium only until its verified end date;
 *  - 'test' policy only: a purchase made less than PROVISIONAL_MS ago (Google's purchase time, not
 *    the device's start-up time) is unlocked provisionally until purchaseTime + PROVISIONAL_MS.
 *    Restarting, blocking the network, clearing data or reinstalling cannot extend that window.
 * 'commercial' policy (Google Play / App Store builds): nothing new is ever unlocked without a valid
 * server answer; no provisional window at all.
 */
export type PurchasePolicy = 'test' | 'commercial';

export function mergePurchase(prev: Entitlements, p: PlayPurchase, v: Verification, now: number, previous: Entitlements = prev, policy: PurchasePolicy = 'test'): Entitlements {
  const next: Entitlements = { ...prev, premium: { ...prev.premium }, packs: [...prev.packs], provisional: [...prev.provisional], checkedAt: now };
  if (p.purchaseState !== PURCHASED) return next;
  const productId = p.productIds[0];
  const subs = purchaseType(p) === 'subs';
  if ('valid' in v) {
    if (!v.valid) return next;
    next.provisional = next.provisional.filter((x) => x !== productId);
    if (v.type === 'subs') next.premium = { ...v.premium };
    else if (isPackId(v.pack) && !next.packs.includes(v.pack)) next.packs.push(v.pack);
    return next;
  }
  const knownPremium = subs && previous.premium.active && !previous.provisional.includes(productId) && previous.premium.until !== null && previous.premium.until > now;
  const knownPack = !subs && isPackId(productId) && previous.packs.includes(productId) && !previous.provisional.includes(productId);
  if (knownPremium) {
    next.premium = { ...previous.premium };
    return next;
  }
  if (knownPack) {
    if (!next.packs.includes(productId)) next.packs.push(productId);
    return next;
  }
  const ends = p.purchaseTime + PROVISIONAL_MS;
  if (policy === 'commercial' || !(p.purchaseTime <= now + 60_000 && now < ends)) return next;
  if (!next.provisional.includes(productId)) next.provisional.push(productId);
  if (subs) next.premium = { active: true, plan: previous.premium.plan, until: ends, autoRenewing: p.autoRenewing };
  else if (isPackId(productId) && !next.packs.includes(productId)) next.packs.push(productId);
  return next;
}

/** Full rebuild from the list Google Play returns (active subscriptions + owned products). */
export function buildEntitlements(purchases: PlayPurchase[], verify: (p: PlayPurchase) => Verification, now: number, previous: Entitlements = defaultEntitlements(), policy: PurchasePolicy = 'test'): Entitlements {
  const start: Entitlements = { ...defaultEntitlements(), checkedAt: now };
  return purchases.reduce<Entitlements>((acc, p) => mergePurchase(acc, p, verify(p), now, previous, policy), start);
}
