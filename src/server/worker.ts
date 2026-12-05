// Cloudflare Worker entry: serves the static app (Workers Static Assets) and the
// purchase-verification API. Static files are served by the assets layer before this
// code runs; only /api/* reaches the Worker (see wrangler.jsonc run_worker_first).
import { allowedOrigin, NotConfiguredError, parseVerifyRequest, verifyPurchase } from './verify';

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  /** JSON key of a Google Cloud service account with access to the Play Console (Worker secret). */
  GOOGLE_SERVICE_ACCOUNT?: string;
}

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const origin = allowedOrigin(request.headers.get('origin'), url.origin);
    const cors: Record<string, string> = origin
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' }
      : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: origin ? 204 : 403, headers: cors });

    if (url.pathname === '/api/health') return json({ ok: true, verification: env.GOOGLE_SERVICE_ACCOUNT ? 'configured' : 'not_configured' }, 200, cors);
    if (url.pathname !== '/api/verify') return json({ error: 'not_found' }, 404, cors);
    if (request.method !== 'POST') return json({ error: 'method' }, 405, cors);
    if (!origin) return json({ error: 'origin' }, 403);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'bad_request' }, 400, cors);
    }
    const req = parseVerifyRequest(body);
    if (!req) return json({ error: 'bad_request' }, 400, cors);
    try {
      return json(await verifyPurchase(req, env.GOOGLE_SERVICE_ACCOUNT), 200, cors);
    } catch (e) {
      if (e instanceof NotConfiguredError) return json({ error: 'not_configured' }, 503, cors);
      return json({ error: 'upstream' }, 502, cors);
    }
  },
};
