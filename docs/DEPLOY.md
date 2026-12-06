# Deployment — Cloudflare Pages

Focus Coffee is hosted on **Cloudflare Pages** (free plan, automatic HTTPS), connected directly to the GitHub repository `VitorDutraMelo/focus-coffee`. Cloudflare builds and publishes every push to `main`; GitHub Actions only runs the quality gate (`.github/workflows/ci.yml`) and does not deploy.

## Project settings

| Setting | Value |
|---|---|
| Project name | `focus-coffee` |
| Production URL | https://focus-coffee.vitordutra1125.workers.dev |
| Git repository | `VitorDutraMelo/focus-coffee` |
| Production branch | `main` (automatic deployments on) |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(empty — repository root)* |
| Node.js | 22 (from `.node-version`; `NODE_VERSION=22` also set as a variable) |
| Other branches | Preview deployments at `https://<branch>.focus-coffee.pages.dev` |

## How the build fits Cloudflare
- **Paths:** assets use relative paths (`base: './'`) and the app uses a hash router (`#/focus`), so no `_redirects` / SPA fallback is needed and deep links work offline.
- **Headers:** `public/_headers` is copied to `dist/` and applied by Cloudflare:
  - `index.html`, `sw.js`, `manifest.webmanifest`: `Cache-Control: no-cache` → updates reach users immediately.
  - `/assets/*` (content-hashed): cached for 1 year, `immutable`.
  - Correct `application/manifest+json` type and basic security headers.
- **Service worker:** `dist/sw.js` is generated at build time with the exact list of files and a content hash. Cloudflare redirects `/index.html` → `/` (308); the worker therefore caches the app shell under `./` and stores every response un-redirected, which browsers require for offline navigation.
- **Data:** user progress lives in each browser's IndexedDB on the user's device. Deployments never touch it.

## Worker API (V1.2)
`wrangler.jsonc` points `main` at `src/server/worker.ts`. Requests to `/api/*` run the Worker first (`run_worker_first`); everything else is served from the static assets (`ASSETS` binding) exactly as before.
- `GET /api/health` → `{ ok, verification: "configured" | "not_configured" }`
- `POST /api/verify` → checks a Google Play purchase token (see docs/MONETIZATION.md)
- The secret `GOOGLE_SERVICE_ACCOUNT` is set in the Cloudflare dashboard (Settings → Variables and secrets), never in the repository. The service worker never caches `/api/`.

## Setting it up (one time)
1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Authorise the **Cloudflare Workers and Pages** GitHub app for `VitorDutraMelo/focus-coffee`.
3. Use the settings in the table above and click **Save and Deploy**.

The same project can also be created through the Cloudflare API (`POST /accounts/{account_id}/pages/projects` with a `source` of type `github`) once the GitHub app is authorised.

## Releasing an update
```bash
git checkout main && git pull
# …make changes…
npm run check            # lint + typecheck + tests + build must pass
git commit -am "…"
git push origin main     # Cloudflare builds and deploys automatically (~1–2 min)
```
Then open https://focus-coffee.vitordutra1125.workers.dev: users with the app open see an **Update** button; tapping it loads the new version without touching their data.

- Prefer working on a branch and opening a pull request: CI runs, and Cloudflare publishes a preview URL for the branch before you merge.
- **Changing the saved data format?** Bump `CURRENT_SCHEMA_VERSION` and add a migration (see `docs/ARCHITECTURE.md`) so existing players keep their progress.
- **Rollback:** Cloudflare dashboard → focus-coffee → Deployments → previous deployment → *Rollback to this deployment*.
