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
 * Without a server answer:
 *  - server not set up yet (`not_configured`): Google Play's word on this device is trusted, for
 *    PROVISIONAL_MS at a time (re-checked at every start-up and restore);
 *  - server set up but unreachable (`network` / `upstream`): only a purchase made in the last
 *    PROVISIONAL_MS, or one this device had already verified (`previous`), is honoured. Blocking
 *    the network therefore cannot unlock anything new.
 */
export function mergePurchase(prev: Entitlements, p: PlayPurchase, v: Verification, now: number, previous: Entitlements = prev): Entitlements {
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
  if (v.error !== 'not_configured') {
    const recent = now - p.purchaseTime < PROVISIONAL_MS;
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
    if (!recent) return next;
  }
  if (!next.provisional.includes(productId)) next.provisional.push(productId);
  if (subs) next.premium = { active: true, plan: previous.premium.plan, until: now + PROVISIONAL_MS, autoRenewing: p.autoRenewing };
  else if (isPackId(productId) && !next.packs.includes(productId)) next.packs.push(productId);
  return next;
}

/** Full rebuild from the list Google Play returns (active subscriptions + owned products). */
export function buildEntitlements(purchases: PlayPurchase[], verify: (p: PlayPurchase) => Verification, now: number, previous: Entitlements = defaultEntitlements()): Entitlements {
  const start: Entitlements = { ...defaultEntitlements(), checkedAt: now };
  return purchases.reduce<Entitlements>((acc, p) => mergePurchase(acc, p, verify(p), now, previous), start);
}
