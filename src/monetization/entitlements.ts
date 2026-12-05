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

/** Applies one purchase to the entitlements. Rejected purchases unlock nothing. */
export function mergePurchase(prev: Entitlements, p: PlayPurchase, v: Verification, now: number): Entitlements {
  const next: Entitlements = { ...prev, premium: { ...prev.premium }, packs: [...prev.packs], provisional: [...prev.provisional], checkedAt: now };
  if (p.purchaseState !== PURCHASED) return next;
  const productId = p.productIds[0];
  if ('valid' in v) {
    if (!v.valid) return next;
    next.provisional = next.provisional.filter((x) => x !== productId);
    if (v.type === 'subs') next.premium = { ...v.premium };
    else if (isPackId(v.pack) && !next.packs.includes(v.pack)) next.packs.push(v.pack);
    return next;
  }
  // Server unreachable or not configured yet: trust Google Play on this device for now.
  if (!next.provisional.includes(productId)) next.provisional.push(productId);
  if (purchaseType(p) === 'subs') next.premium = { active: true, plan: prev.premium.plan, until: null, autoRenewing: p.autoRenewing };
  else if (isPackId(productId) && !next.packs.includes(productId)) next.packs.push(productId);
  return next;
}

/** Full rebuild from the list Google Play returns (active subscriptions + owned products). */
export function buildEntitlements(purchases: PlayPurchase[], verify: (p: PlayPurchase) => Verification, now: number): Entitlements {
  const start: Entitlements = { ...defaultEntitlements(), checkedAt: now };
  return purchases.reduce<Entitlements>((acc, p) => mergePurchase(acc, p, verify(p), now), start);
}
