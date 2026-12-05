// Bridge to the native Google Play Billing plugin (android/.../billing/BillingPlugin.java).
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { PlayPurchase } from './entitlements';

export interface PricingPhase {
  price: string;
  priceMicros: number;
  currency: string;
  /** ISO-8601 period, e.g. P1M, P1Y, P7D. */
  period: string;
  cycles: number;
}
export interface PlayProduct {
  productId: string;
  type: 'subs' | 'inapp';
  title: string;
  description: string;
  price?: string;
  priceMicros?: number;
  currency?: string;
  offers: { basePlanId: string; offerId: string | null; offerToken: string; phases: PricingPhase[] }[];
}

interface BillingPlugin {
  isAvailable(): Promise<{ available: boolean }>;
  getProducts(o: { subscriptionId: string; inappIds: string[] }): Promise<{ products: PlayProduct[] }>;
  purchase(o: { productId: string; offerToken?: string; accountId?: string }): Promise<{ responseCode: number }>;
  queryPurchases(): Promise<{ ok: boolean; purchases: PlayPurchase[] }>;
  acknowledge(o: { purchaseToken: string }): Promise<{ responseCode: number }>;
  manageSubscriptions(o: { productId?: string }): Promise<void>;
  addListener(event: 'purchasesUpdated', fn: (e: { responseCode: number; purchases: PlayPurchase[] }) => void): Promise<PluginListenerHandle>;
}

export const Billing = registerPlugin<BillingPlugin>('Billing');

/** BillingResponseCode values used by the UI. */
export const RESPONSE = { OK: 0, USER_CANCELED: 1, ITEM_ALREADY_OWNED: 7 } as const;
