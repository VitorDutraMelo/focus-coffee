# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [1.2.0] — 2026-12-05 — Monetization Edition
### Added
- **Focus Coffee Premium** (Google Play subscription `premium`, base plans `monthly` and `yearly`): no ads, 5 exclusive golden items (machine, throne chair, crystal table, gold marble floor, lucky cat) and +10% coins per focus session. New Premium screen, crown entry in the navigation and Home, Premium tab in the shop, manage/restore in Settings.
- **Theme packs** (one-time products `pack_sakura`, `pack_winter`, `pack_starlight`): 15 new original items with their own wall and floor patterns.
- **Google Play Billing**: own Capacitor plugin on Play Billing Library 9.1 (products, purchase, pending purchases, restore, acknowledge, manage subscription).
- **Purchase verification**: the Cloudflare Worker now serves `/api/verify`, which checks purchase tokens with the Google Play Developer API using a service account stored as a Cloudflare secret, and acknowledges them. Works without the server too (provisional unlock, re-checked later).
- **AdMob** (via `@capacitor-community/admob`) with Google UMP consent: optional rewarded video (+25 coins, 3 per day) and an interstitial at most every 3 sessions, only after a session. Ad privacy choices in Settings.
- Tests for entitlements, paid-item access and revocation, Premium bonus, ad limits and pacing, schema v4, backup stripping, client and server verification.

### Changed
- Data schema v4 (additive: empty entitlements and ad counters; nothing is removed).
- Privacy policy, terms, Data safety, content rating and store listings updated for ads and purchases.
- Android versionCode 10200, versionName 1.2.0.

### Security
- Backups never carry purchases; importing one cannot unlock paid items.
- Paid items are not in the coin catalogue and are never marked as owned; access is derived from verified purchases only.

## [1.1.0] — 2026-12-04 — Google Play Edition
### Added
- **Cozy experience:** visual polish, living café that follows the time of day, original synthesised ambient sounds, dark mode.
- **Gamification:** daily/weekly goals with rest days and monthly calendar; daily and weekly missions with anti-farming rules; collectibles; 5 café evolution stages with celebrations; shop expanded to 60+ items in 13 categories with search, theme filters, inventory and level locks; barista and Mocha customisation; 29 achievements.
- **Productivity:** Pomodoro, Deep Focus and custom modes; automatic focus/break cycles reconciled from timestamps (a paid session never runs unattended); configurable break lengths; three chimes; per-type notification choices; statistics screen with charts, productive hours, categories and a 12-week calendar.
- **Backups v2:** app version and summary in the file, preview before import, safety copies you can restore, automatic pruning; crash screen with recovery.
- **Android app (Capacitor 9):** `com.focuscoffee.app`, targetSdk 36, versionCode 10100; local notifications (session end, break end, daily reminder, goal reminder) with permission asked only when enabled; precise-alarm hint; back button handling; edge-to-edge system bars; splash; adaptive + themed launcher icon; backups through the share sheet; CI that builds and verifies debug APK, release AAB and release APK.
- **Google Play material:** 512 icon, feature graphics, 8 real screenshots per language, pt-BR and en-GB listings, public privacy policy and terms (`/legal/`), Data safety and content-rating guides.

### Changed
- Data schema v3 (additive migrations from v1 and v2; nothing a user earned is removed).
- Breaks can be 1–60 min.

### Fixed
- The service worker no longer stores other pages of the site (e.g. the privacy policy) as the offline app shell.

## [1.0.0] — 2026-12-04
### Added
- First release of Focus Coffee.
- Onboarding (name, barista, café name, language, free starter café), shown only on first use and replayable from Settings.
- Home with illustrated layered café scene that reflects equipped items, level/XP, coins, streak, Start Focus and shortcuts.
- Timestamp-based focus timer: 25/50/60/custom, pause, resume, cancel, completion, 5/15-min breaks, chime, notifications, history, optional task link, reward animation, recovery after reopening.
- Virtual economy: wallet, transactions, XP, levels, rewards, purchase control, duplicate-reward protection.
- Tasks: CRUD, categories, priority, deadline, filters, focus linking.
- Shop with 27 original items across 8 categories; buy, equip, swap, inventory, live preview.
- Profile with stats, weekly chart and 8 achievements.
- Settings: profile, language (pt-BR / en-GB), sounds, notifications, backup export/import, reset.
- IndexedDB persistence with schema versioning, migrations, validation, revision-based overwrite protection, safety snapshots.
- PWA: manifest, service worker with exact precache, 192/512 and maskable icons, offline use, safe areas, update prompt.
- Desktop layout with side navigation.
- 65 automated tests; GitHub Actions CI (lint, type check, tests, build).
- Hosting on Cloudflare Pages with `_headers` (no-cache for HTML/service worker, immutable hashed assets, manifest MIME type, security headers).

### Fixed (before release)
- Offline navigation on hosts that redirect `/index.html` → `/` (Cloudflare Pages): the service worker now caches the app shell under `./` and stores responses un-redirected.
- First visit no longer reloads the page when the service worker takes control (could reset onboarding); reloads only happen after the user taps **Update**.
