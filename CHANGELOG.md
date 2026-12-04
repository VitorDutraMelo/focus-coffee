# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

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
