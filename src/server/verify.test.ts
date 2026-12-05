// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { __resetTokenCacheForTests, allowedOrigin, interpretProduct, interpretSubscription, NotConfiguredError, parseVerifyRequest, verifyPurchase } from './verify';
import worker from './worker';

const NOW = Date.parse('2026-12-05T12:00:00Z');
const TOKEN = 'abcdefghijklmnop.AO-J1Oz_token';

async function serviceAccount(): Promise<string> {
  const pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----\n`;
  return JSON.stringify({ client_email: 'verifier@example.iam.gserviceaccount.com', private_key: pem });
}

function fakeGoogle(routes: Record<string, unknown>) {
  const calls: { url: string; method: string }[] = [];
  const fetcher = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, method: init?.method ?? 'GET' });
    if (u.startsWith('https://oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'ya29.test', expires_in: 3600 }));
    if (u.endsWith(':acknowledge')) return new Response('{}');
    const hit = Object.entries(routes).find(([k]) => u.includes(k));
    return hit ? new Response(JSON.stringify(hit[1])) : new Response('{}', { status: 404 });
  });
  return { fetcher: fetcher as unknown as typeof fetch, calls };
}

beforeEach(() => __resetTokenCacheForTests());

describe('purchase verification server', () => {
  it('accepts only known products and well-formed tokens', () => {
    expect(parseVerifyRequest({ type: 'subs', productId: 'premium', purchaseToken: TOKEN })).toEqual({ type: 'subs', productId: 'premium', purchaseToken: TOKEN });
    expect(parseVerifyRequest({ type: 'inapp', productId: 'pack_japanese', purchaseToken: TOKEN })?.productId).toBe('pack_japanese');
    expect(parseVerifyRequest({ type: 'inapp', productId: 'premium', purchaseToken: TOKEN })).toBeNull();
    expect(parseVerifyRequest({ type: 'inapp', productId: 'coins_9999', purchaseToken: TOKEN })).toBeNull();
    expect(parseVerifyRequest({ type: 'subs', productId: 'premium', purchaseToken: 'x' })).toBeNull();
    expect(parseVerifyRequest({ type: 'subs', productId: 'premium', purchaseToken: '../../etc/passwd?x' })).toBeNull();
    expect(parseVerifyRequest(null)).toBeNull();
  });

  it('reads subscription state, plan, expiry and renewal', () => {
    const active = interpretSubscription(
      { subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING', lineItems: [{ productId: 'premium', expiryTime: '2027-01-05T12:00:00Z', offerDetails: { basePlanId: 'monthly' }, autoRenewingPlan: { autoRenewEnabled: true } }] },
      NOW,
    );
    expect(active).toMatchObject({ valid: true, needsAck: true, premium: { active: true, plan: 'monthly', autoRenewing: true, until: Date.parse('2027-01-05T12:00:00Z') } });
    // Cancelled but still paid up: active until expiry, no renewal.
    const cancelled = interpretSubscription({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', lineItems: [{ productId: 'premium', expiryTime: '2026-12-20T00:00:00Z', offerDetails: { basePlanId: 'yearly' } }] }, NOW);
    expect(cancelled).toMatchObject({ valid: true, premium: { active: true, plan: 'yearly', autoRenewing: false } });
    const expired = interpretSubscription({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', lineItems: [{ productId: 'premium', expiryTime: '2026-11-01T00:00:00Z' }] }, NOW);
    expect(expired).toMatchObject({ valid: true, premium: { active: false } });
    expect(interpretSubscription({ lineItems: [{ productId: 'other' }] }, NOW)).toEqual({ valid: false, reason: 'product' });
  });

  it('only accepts completed one-time purchases', () => {
    expect(interpretProduct('pack_christmas', { purchaseState: 0, acknowledgementState: 0 })).toEqual({ valid: true, type: 'inapp', productId: 'pack_christmas', pack: 'pack_christmas', needsAck: true });
    expect(interpretProduct('pack_christmas', { purchaseState: 1 })).toEqual({ valid: false, reason: 'cancelled' });
    expect(interpretProduct('pack_christmas', { purchaseState: 2 })).toEqual({ valid: false, reason: 'pending' });
  });

  it('signs a service-account JWT, verifies with Google Play and acknowledges', async () => {
    const sa = await serviceAccount();
    const { fetcher, calls } = fakeGoogle({ '/purchases/products/pack_japanese/tokens/': { purchaseState: 0, acknowledgementState: 0 } });
    const r = await verifyPurchase({ type: 'inapp', productId: 'pack_japanese', purchaseToken: TOKEN }, sa, fetcher, NOW);
    expect(r).toMatchObject({ valid: true, pack: 'pack_japanese' });
    expect(calls[0].url).toBe('https://oauth2.googleapis.com/token');
    expect(calls.some((c) => c.url.includes('/applications/com.focuscoffee.app/purchases/products/pack_japanese/tokens/') && c.method === 'GET')).toBe(true);
    expect(calls.some((c) => c.url.endsWith(':acknowledge') && c.method === 'POST')).toBe(true);
    // Unknown tokens are rejected, not trusted.
    const bad = await verifyPurchase({ type: 'subs', productId: 'premium', purchaseToken: TOKEN }, sa, fetcher, NOW);
    expect(bad).toEqual({ valid: false, reason: 'unknown_token' });
  });

  it('refuses to guess when the secret is missing', async () => {
    await expect(verifyPurchase({ type: 'subs', productId: 'premium', purchaseToken: TOKEN }, undefined)).rejects.toBeInstanceOf(NotConfiguredError);
  });

  it('only answers the app origins', () => {
    expect(allowedOrigin('https://localhost', 'https://focus.example')).toBe('https://localhost');
    expect(allowedOrigin('https://focus.example', 'https://focus.example')).toBe('https://focus.example');
    expect(allowedOrigin('https://evil.example', 'https://focus.example')).toBeNull();
  });

  it('worker: static files go to assets, API answers 503 until configured', async () => {
    const assets = { fetch: vi.fn(async () => new Response('app')) };
    const page = await worker.fetch(new Request('https://focus.example/legal/privacy.html'), { ASSETS: assets });
    expect(await page.text()).toBe('app');
    const req = () =>
      new Request('https://focus.example/api/verify', { method: 'POST', headers: { origin: 'https://localhost', 'content-type': 'application/json' }, body: JSON.stringify({ type: 'subs', productId: 'premium', purchaseToken: TOKEN }) });
    const res = await worker.fetch(req(), { ASSETS: assets });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'not_configured' });
    expect(res.headers.get('access-control-allow-origin')).toBe('https://localhost');
    const foreign = await worker.fetch(new Request('https://focus.example/api/verify', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' }), { ASSETS: assets });
    expect(foreign.status).toBe(403);
  });
});
