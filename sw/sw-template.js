/* Focus Coffee service worker. Generated at build time by vite.config.ts, which
 * fills in VERSION and the exact PRECACHE list of the build output.
 * The service worker only caches the app's code and artwork; the player's
 * progress lives in IndexedDB and is never touched by updates. */
const VERSION = '__VERSION__';
const CACHE = `focus-coffee-${VERSION}`;
const PRECACHE = __PRECACHE__;

// Hosts such as Cloudflare Pages redirect /index.html to /. Browsers refuse redirected
// responses for navigations, so every precached response is stored un-redirected.
async function cleanResponse(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        PRECACHE.map(async (url) => {
          const res = await fetch(url, { cache: 'reload' });
          if (!res.ok) throw new Error(`Precache failed: ${url} (${res.status})`);
          await cache.put(url, await cleanResponse(res));
        }),
      ),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('focus-coffee-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // The purchase-verification API (Cloudflare Worker) is always live, never cached.
  if (url.pathname.startsWith(new URL(self.registration.scope).pathname + 'api/')) return;

  // Other pages on the site (privacy policy, terms): plain network, never stored as the app shell.
  const scope = new URL(self.registration.scope).pathname;
  const isShell = url.pathname === scope || url.pathname === scope + 'index.html';
  if (req.mode === 'navigate' && !isShell) return;

  // App shell: network first (fresh when online), cached index.html when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res.ok) {
            const copy = await cleanResponse(res.clone());
            caches.open(CACHE).then((c) => c.put('./', copy));
          }
          return res;
        })
        .catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true })),
    );
    return;
  }

  // Hashed static assets: cache first.
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./#/focus');
    }),
  );
});
