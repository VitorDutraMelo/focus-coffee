<p align="center"><img src="public/icons/icon-192.png" width="96" alt="Focus Coffee icon"></p>

# Focus Coffee

**Your time. Your coffee. Your focus.**

A cozy, gamified productivity app. Focus sessions earn virtual coins that you spend to build and decorate your own illustrated coffee shop. Installable as a PWA on Android, iPhone, tablets and computers, and works offline.

> Coins have no monetary value and cannot be bought. The Android app offers an optional Premium subscription and theme packs through Google Play and shows AdMob ads to non-Premium users; the web app stays free with no ads. See [docs/MONETIZATION.md](docs/MONETIZATION.md).

## Features (V1.2)
- **Focus timer** — Classic (25/50/60), Pomodoro, Deep Focus and custom (5–180 min); automatic focus/break cycles with long breaks; configurable lengths; three chimes. Timestamp-based: survives tab switches, screen lock and restarts, and never pays twice.
- **Tasks** — categories, priority, deadline, filters, focus on a task.
- **Goals & missions** — daily/weekly goals, rest days, monthly calendar, records; daily and weekly missions that count only real focus.
- **Your café** — 60+ original items in 13 categories, search, filters, inventory; 5 evolution stages; barista and Mocha the cat customisation; 29 achievements.
- **Statistics** — today/week/month/all time, daily and monthly charts, most productive hours, categories, 12-week calendar (each chart has a table view).
- **Cosy** — dark mode, a café that follows the time of day, original synthesised ambient sounds.
- **Data safety** — IndexedDB with additive migrations (updates never wipe progress), backup v2 with preview, safety copies you can restore, multi-tab protection.
- **Premium & theme packs (Android)** — Google Play Billing (own native plugin) with server-side verification in the Cloudflare Worker; Premium (£2.99/month, £24.99/year reference) removes ads, adds the Starlight collection and +10% coins per focus session; 4 one-time theme packs (Japanese, London, Christmas, Luxury Coffee); optional rewarded video only, up to 5 a day, never during focus (AdMob with UMP consent).
- **Android app** — Capacitor build with local notifications (session, break, daily and goal reminders), back button, edge-to-edge, splash, themed icon, share-sheet backups. See [docs/ANDROID.md](docs/ANDROID.md).

**Android test APK (no login):** https://github.com/VitorDutraMelo/focus-coffee/releases/latest/download/focus-coffee.apk — publishing a GitHub Release with tag `vX.Y.Z` makes CI build and attach the APK to it (see `.github/workflows/android.yml`).

**App:** served by the Cloudflare Worker `focus-coffee` (Workers Builds deploys every push to `main`).

Privacy: [public/legal/privacy.html](public/legal/privacy.html) (served at `/legal/privacy.html`) · Terms: `/legal/terms.html` · Play Store material: [store/README.md](store/README.md)

Rules: [GAME_RULES.md](GAME_RULES.md) · Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Deploy: [docs/DEPLOY.md](docs/DEPLOY.md) · Status: [PROJECT_STATUS.md](PROJECT_STATUS.md) · Changes: [CHANGELOG.md](CHANGELOG.md) · Credits: [CREDITS.md](CREDITS.md)

## Your data
Progress is stored **only on this device**, in the browser's IndexedDB. There is no account and no sync between devices. Clearing the browser's site data or uninstalling the app can erase your progress — use **Settings → Export backup** regularly. Updating the app never deletes your progress.

## Run locally
Requirements: Node.js 22+ (24 for the Capacitor CLI / Android).

```bash
npm install
npm run dev        # http://localhost:5173
```

## Quality checks
```bash
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm test           # Vitest (unit + integration)
npm run build      # production build in dist/ (includes the service worker)
npm run check      # all of the above
npm run preview    # serve dist/ at http://localhost:4173
```

## Deploy

Official hosting: **Cloudflare Workers Static Assets** (Worker `focus-coffee`, configured in `wrangler.jsonc`).

Cloudflare Workers Builds is connected to this repository and builds every push to `main` (`npm run build` → `dist/`). The **Android** workflow builds the APK/AAB on every push (see [docs/ANDROID.md](docs/ANDROID.md)). GitHub Actions runs lint, type check, tests and build on every push and pull request. Full settings, headers, rollback and the release checklist: **[docs/DEPLOY.md](docs/DEPLOY.md)**.

The build is fully static with relative paths, so `dist/` can also be uploaded to any static host.

## Install on your phone
- **Android app:** install the APK from the latest **Android** workflow run (GitHub → Actions → Artifacts) — or, once published, from Google Play.
- **Android (Chrome):** open the link → menu ⋮ → *Install app* / *Add to Home screen* (or **Settings → Install app** inside Focus Coffee).
- **iPhone/iPad (Safari):** open the link → Share → *Add to Home Screen*. Notifications on iOS require iOS 16.4+ and the app installed to the Home Screen.

## Tech
React 19 · TypeScript · Vite · Tailwind CSS 4 · Framer Motion · idb (IndexedDB) · Vitest · Testing Library · hand-written service worker · Capacitor 9 (Android). No backend, no paid services.

## Regenerating icons
Edit the master SVGs in `assets/brand/` and run `npm run icons` (uses Playwright's Chromium).
