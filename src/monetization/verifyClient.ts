// Asks the verification server (src/server/worker.ts) about a purchase.
import { isNative } from '../lib/platform';
import { purchaseType, type PlayPurchase, type Verification } from './entitlements';

/** Where the Worker lives. The Android app needs the public address (VITE_API_BASE at build time). */
export function apiBase(): string {
  const configured = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/+$/, '');
  if (configured) return configured;
  return isNative() ? '' : window.location.origin;
}

export async function verifyWithServer(p: PlayPurchase, fetcher: typeof fetch = fetch): Promise<Verification> {
  const base = apiBase();
  if (!base) return { error: 'not_configured' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetcher(`${base}/api/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: p.productIds[0], purchaseToken: p.purchaseToken, type: purchaseType(p) }),
      signal: ctrl.signal,
    });
    if (res.status === 503) return { error: 'not_configured' };
    if (!res.ok) return { error: 'upstream' };
    return (await res.json()) as Verification;
  } catch {
    return { error: 'network' };
  } finally {
    clearTimeout(timer);
  }
}
