// Server-side verification of Google Play purchases (runs in the Cloudflare Worker).
// The app sends the purchase token; the Worker asks the Google Play Developer API whether
// it is real, acknowledges it, and answers with what it unlocks. The service-account key
// is a Worker secret (GOOGLE_SERVICE_ACCOUNT) and never reaches the app or the repository.

export const PACKAGE_NAME = 'com.focuscoffee.app';
export const SUBSCRIPTION_ID = 'premium';
export const PACK_PRODUCTS = ['pack_japanese', 'pack_london', 'pack_christmas', 'pack_luxury'] as const;
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';

export interface VerifyRequest {
  productId: string;
  purchaseToken: string;
  type: 'subs' | 'inapp';
}

export type VerifyResult =
  | { valid: true; type: 'subs'; productId: string; premium: { active: boolean; plan: 'monthly' | 'yearly' | null; until: number | null; autoRenewing: boolean }; needsAck: boolean }
  | { valid: true; type: 'inapp'; productId: string; pack: string; needsAck: boolean }
  | { valid: false; reason: string };

/** Rejects malformed requests before anything is sent to Google. */
export function parseVerifyRequest(body: unknown): VerifyRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (typeof b.purchaseToken !== 'string' || b.purchaseToken.length < 10 || b.purchaseToken.length > 4096) return null;
  if (!/^[A-Za-z0-9._:-]+$/.test(b.purchaseToken)) return null;
  if (b.type === 'subs' && b.productId === SUBSCRIPTION_ID) return { type: 'subs', productId: SUBSCRIPTION_ID, purchaseToken: b.purchaseToken };
  if (b.type === 'inapp' && (PACK_PRODUCTS as readonly string[]).includes(b.productId as string))
    return { type: 'inapp', productId: b.productId as string, purchaseToken: b.purchaseToken };
  return null;
}

const ACTIVE_STATES = new Set(['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD']);

/** Interprets purchases.subscriptionsv2.get. */
export function interpretSubscription(json: Record<string, unknown>, now: number): VerifyResult {
  const items = Array.isArray(json.lineItems) ? (json.lineItems as Record<string, unknown>[]) : [];
  const item = items.find((i) => i.productId === SUBSCRIPTION_ID);
  if (!item) return { valid: false, reason: 'product' };
  const until = typeof item.expiryTime === 'string' ? Date.parse(item.expiryTime) : NaN;
  const state = String(json.subscriptionState ?? '');
  // A cancelled subscription stays usable until the end of the period that was paid for.
  const paidUp = (state === 'SUBSCRIPTION_STATE_CANCELED' || state === 'SUBSCRIPTION_STATE_ACTIVE') && Number.isFinite(until) && until > now;
  const active = ACTIVE_STATES.has(state) || paidUp;
  const offer = (item.offerDetails ?? {}) as Record<string, unknown>;
  const plan = offer.basePlanId === 'monthly' || offer.basePlanId === 'yearly' ? offer.basePlanId : null;
  const auto = (item.autoRenewingPlan ?? null) as Record<string, unknown> | null;
  return {
    valid: true,
    type: 'subs',
    productId: SUBSCRIPTION_ID,
    premium: { active, plan, until: Number.isFinite(until) ? until : null, autoRenewing: !!auto && auto.autoRenewEnabled === true },
    needsAck: json.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' && active,
  };
}

/** Interprets purchases.products.get (purchaseState 0 = purchased, 1 = cancelled/refunded, 2 = pending). */
export function interpretProduct(productId: string, json: Record<string, unknown>): VerifyResult {
  if (json.purchaseState !== 0) return { valid: false, reason: json.purchaseState === 2 ? 'pending' : 'cancelled' };
  return { valid: true, type: 'inapp', productId, pack: productId, needsAck: json.acknowledgementState === 0 };
}

/* --------------------------- Google OAuth (service account) --------------------------- */

interface ServiceAccount {
  client_email: string;
  private_key: string;
}
let cached: { token: string; exp: number } | null = null;

const b64url = (bytes: ArrayBuffer | Uint8Array | string) => {
  const arr = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function accessToken(sa: ServiceAccount, fetcher: typeof fetch, now: number): Promise<string> {
  if (cached && cached.exp - 60_000 > now) return cached.token;
  const iat = Math.floor(now / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(
    JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }),
  );
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claims}`));
  const res = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`oauth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: now + j.expires_in * 1000 };
  return j.access_token;
}

export class NotConfiguredError extends Error {}

/** Verifies (and acknowledges) one purchase with the Google Play Developer API. */
export async function verifyPurchase(req: VerifyRequest, serviceAccountJson: string | undefined, fetcher: typeof fetch = fetch, now = Date.now()): Promise<VerifyResult> {
  if (!serviceAccountJson) throw new NotConfiguredError('GOOGLE_SERVICE_ACCOUNT secret is not set');
  const sa = JSON.parse(serviceAccountJson) as ServiceAccount;
  const token = await accessToken(sa, fetcher, now);
  const auth = { authorization: `Bearer ${token}` };
  const t = encodeURIComponent(req.purchaseToken);
  if (req.type === 'subs') {
    const res = await fetcher(`${API}/${PACKAGE_NAME}/purchases/subscriptionsv2/tokens/${t}`, { headers: auth });
    if (res.status === 404 || res.status === 400 || res.status === 410) return { valid: false, reason: 'unknown_token' };
    if (!res.ok) throw new Error(`play ${res.status}`);
    const result = interpretSubscription((await res.json()) as Record<string, unknown>, now);
    if (result.valid && result.needsAck) {
      await fetcher(`${API}/${PACKAGE_NAME}/purchases/subscriptions/${SUBSCRIPTION_ID}/tokens/${t}:acknowledge`, { method: 'POST', headers: auth });
    }
    return result;
  }
  const res = await fetcher(`${API}/${PACKAGE_NAME}/purchases/products/${req.productId}/tokens/${t}`, { headers: auth });
  if (res.status === 404 || res.status === 400 || res.status === 410) return { valid: false, reason: 'unknown_token' };
  if (!res.ok) throw new Error(`play ${res.status}`);
  const result = interpretProduct(req.productId, (await res.json()) as Record<string, unknown>);
  if (result.valid && result.needsAck) {
    await fetcher(`${API}/${PACKAGE_NAME}/purchases/products/${req.productId}/tokens/${t}:acknowledge`, { method: 'POST', headers: auth });
  }
  return result;
}

/** Only the app itself may call the API (Android WebView origin and the site itself). */
export function allowedOrigin(origin: string | null, self: string): string | null {
  if (!origin) return null;
  if (origin === 'https://localhost' || origin === 'http://localhost' || origin === self) return origin;
  return null;
}

export const __resetTokenCacheForTests = () => {
  cached = null;
};
