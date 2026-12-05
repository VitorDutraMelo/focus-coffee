import { describe, expect, it, vi } from 'vitest';
import { verifyWithServer } from './verifyClient';
import type { PlayPurchase } from './entitlements';

const p: PlayPurchase = { productIds: ['pack_japanese'], purchaseToken: 'token-1234567890', purchaseState: 1, acknowledged: false, autoRenewing: false, purchaseTime: 0 };
const reply = (status: number, body: unknown = {}) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('verifyWithServer', () => {
  it('sends only the product, token and type to /api/verify', async () => {
    const f = reply(200, { valid: true, type: 'inapp', productId: 'pack_japanese', pack: 'pack_japanese', needsAck: false });
    const v = await verifyWithServer(p, f as unknown as typeof fetch);
    expect(v).toMatchObject({ valid: true, pack: 'pack_japanese' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/verify$/);
    expect(JSON.parse(init.body as string)).toEqual({ productId: 'pack_japanese', purchaseToken: 'token-1234567890', type: 'inapp' });
  });

  it('tells "server not set up", "server error" and "offline" apart from a real refusal', async () => {
    expect(await verifyWithServer(p, reply(503) as unknown as typeof fetch)).toEqual({ error: 'not_configured' });
    expect(await verifyWithServer(p, reply(502) as unknown as typeof fetch)).toEqual({ error: 'upstream' });
    expect(await verifyWithServer(p, vi.fn(async () => { throw new TypeError('offline'); }) as unknown as typeof fetch)).toEqual({ error: 'network' });
    expect(await verifyWithServer(p, reply(200, { valid: false, reason: 'unknown_token' }) as unknown as typeof fetch)).toEqual({ valid: false, reason: 'unknown_token' });
  });
});
