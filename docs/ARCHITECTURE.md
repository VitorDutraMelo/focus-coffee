# Architecture

Focus Coffee is a static, offline-first PWA. There is no backend: all data lives in the browser's IndexedDB.

```
src/
  domain/        Pure game logic — no React, no browser APIs. 100% unit-tested.
    types.ts       GameState and every persisted shape
    game.ts        The reducer: every state change (onboarding, timer, tasks, shop…)
    economy.ts     Rewards, XP and levels
    timer.ts       Timestamp-based timer maths
    catalog.ts     Shop catalogue (27 items, 8 categories)
    achievements.ts, stats.ts
  storage/       Persistence
    db.ts          IndexedDB (one atomic record + revision + snapshots)
    migrations.ts  Schema versioning, migrations, normalisation
    validate.ts    Structural validation of untrusted data
    backup.ts      JSON export / validated import
  store/         GameProvider: connects the reducer to React, IndexedDB, timers, sound, notifications, other tabs
  i18n/          Centralised translations (en-GB is the typed source; pt-BR must match it at compile time)
  art/           Original SVG artwork as React components (brand, mascot, baristas, café scene, items, icons, badges)
  components/    UI primitives (buttons, cards, modals, toasts, navigation)
  screens/       Onboarding, Home, Tasks, Focus, Shop, Profile, Settings
  lib/           Small browser helpers (router, sound, notifications, PWA, ids)
sw/sw-template.js  Service worker template (filled in at build time)
assets/brand/      Master SVGs for the app icons
scripts/           Icon generation
```

## Data flow

```
UI event → act(action) → reduce(state, {…action, now}) → new state
                                         │
                       React re-render ◄─┴─► save queue → IndexedDB (revision check) → BroadcastChannel → other tabs reload
```

- `reduce` is pure and receives the current time inside the action, so every rule is deterministic and testable.
- The UI never mutates state directly; every change is an `Action`.

## Timer
- A running timer is stored as `{ startedAt, pausedAt, pausedTotalMs, minutes }`. Remaining time = `minutes − (now − startedAt − pausedTotalMs)`.
- `setInterval` only triggers re-renders (once per second). The truth is always the timestamps, so switching tabs, locking the phone or closing the app does not drift the timer.
- A `tick` action finishes the timer when the time is up. Ticks happen every second, on `visibilitychange`/`focus`/`pageshow`, on a one-shot timeout at the exact end time, and once at start-up (recovery of sessions that ended while the app was closed).

## Persistence and data safety
- The whole `GameState` is stored as **one record** (`kv/state`) → saves are atomic; coins, sessions and transactions can't be half-written.
- Each record has a `schemaVersion` and a `revision`. A save only succeeds if the stored revision equals the one this tab loaded; otherwise the tab reloads instead of overwriting newer data (multi-tab / stale-tab protection).
- Safety snapshots are written before an import (`snapshot:pre-import:*`), a reset (`snapshot:pre-reset:*`), a migration (`snapshot:pre-migration:*`) and when an unreadable record is found (`snapshot:corrupt:*`). Nothing is silently deleted.
- `navigator.storage.persist()` is requested to reduce the risk of eviction.
- Storage errors (quota, private mode, unavailable IndexedDB) are shown to the user in a banner; the app keeps working in memory.

### Changing the data format
1. Bump `CURRENT_SCHEMA_VERSION` in `src/storage/migrations.ts`.
2. Add `MIGRATIONS[oldVersion] = (data) => newData`.
3. Update `validate.ts` and add a test. Old saves and old backups will then be migrated automatically.
Purely additive fields can also be handled by `normalizeState` defaults.

## Service worker / updates
- At build time `vite.config.ts` writes `dist/sw.js` with the exact list of built files and a content hash as its version.
- Install precaches the app shell (under `./`, never the redirected `/index.html`) and stores every response un-redirected; navigation is network-first with offline fallback; static assets are cache-first.
- The page reloads only after the user taps **Update** (not when the first install claims the page).
- A new version shows an "Update" button; activating it only swaps code caches. **IndexedDB is never touched by updates.**

## Café scene
`art/CafeScene.tsx` composes layers in a 360×260 SVG: wall pattern → floor pattern → window → wall decor → counter → machine → rug → plant → chairs → table → barista → cat → lighting. Each equipped item is drawn in a 100×100 art box and placed at a predefined slot (some items, like hanging plants or fairy lights, have their own slot). No game engine.

## Routing
A tiny hash router (`#/home`, `#/tasks`, `#/focus?task=…`, `#/shop`, `#/profile`, `#/settings`) — works on any static host and offline, with relative asset paths, so the same build runs at a domain root or a sub-path.
