<p align="center"><img src="public/icons/icon-192.png" width="96" alt="Focus Coffee icon"></p>

# Focus Coffee

**Your time. Your coffee. Your focus.**

A cozy, gamified productivity app. Focus sessions earn virtual coins that you spend to build and decorate your own illustrated coffee shop. Installable as a PWA on Android, iPhone, tablets and computers, and works offline.

> Coins have no monetary value. There are no purchases with real money.

## Features
- **Onboarding** — name, barista (4 characters), café name, language (Português (Brasil) / English (UK)); a free starter café.
- **Home** — your café, avatar, level and XP bar, coins, productive-day streak, Start Focus, shortcuts.
- **Focus** — 25 / 50 / 60 min or custom (5–180), pause / resume / cancel, 5- and 15-min breaks, chime, notifications, optional task link, history, reward animation. Timestamp-based: survives tab switches, screen lock and app restarts.
- **Tasks** — create, edit, delete, complete; Work / Study / Personal; priority; deadline; category and status filters; focus on a task.
- **Shop (My Café)** — 27 original items in 8 categories (tables, chairs, plants, lighting, machines, decor, walls, floors); live preview, buy, equip, swap; the café changes visually.
- **Profile** — level, XP, hours focused, sessions, tasks done, coins earned, streak and best streak, weekly chart, 8 achievements.
- **Settings** — name, café name, barista, language, sounds, notifications, backup export / import, replay onboarding, reset with typed confirmation.
- **Data safety** — IndexedDB, versioned schema with migrations, validated backups, duplicate-reward protection, multi-tab overwrite protection, safety snapshots.

Rules: [GAME_RULES.md](GAME_RULES.md) · Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Status: [PROJECT_STATUS.md](PROJECT_STATUS.md) · Changes: [CHANGELOG.md](CHANGELOG.md) · Credits: [CREDITS.md](CREDITS.md)

## Your data
Progress is stored **only on this device**, in the browser's IndexedDB. There is no account and no sync between devices in V1.0. Clearing the browser's site data or uninstalling the app can erase your progress — use **Settings → Export backup** regularly. Updating the app never deletes your progress.

## Run locally
Requirements: Node.js 20+ (22 recommended).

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

The build in `dist/` is fully static and uses relative paths, so it works at a domain root or in a sub-folder.

### GitHub Pages (automatic, recommended)
1. Push this repository to GitHub (branch `main`).
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs lint, type check, tests and build ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) and publishes to `https://<user>.github.io/focus-coffee/`.

### Cloudflare Pages
1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → choose this repository.
2. Build command: `npm run build` · Output directory: `dist` · Environment variable `NODE_VERSION=22`.

### Any static host
Run `npm run build` and upload the contents of `dist/`. Serve `sw.js` with `Cache-Control: no-cache` if your host allows it.

## Install on your phone
- **Android (Chrome):** open the link → menu ⋮ → *Install app* / *Add to Home screen* (or **Settings → Install app** inside Focus Coffee).
- **iPhone/iPad (Safari):** open the link → Share → *Add to Home Screen*. Notifications on iOS require iOS 16.4+ and the app installed to the Home Screen.

## Tech
React 19 · TypeScript · Vite · Tailwind CSS 4 · Framer Motion · idb (IndexedDB) · Vitest · Testing Library · hand-written service worker. No backend, no paid services.

## Regenerating icons
Edit the master SVGs in `assets/brand/` and run `npm run icons` (uses Playwright's Chromium).
