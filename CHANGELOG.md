# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [1.2.2] — 2026-12-07 — Mobile responsiveness
### Fixed
- **Horizontal scroll with long names**: single-column grids used `auto` tracks that grew to fit truncated text (the Home screen was 453 px wide on a 320 px phone). All such grids now use `minmax(0,1fr)`.
- **Content hidden behind the Android navigation bar** (edge-to-edge): the space kept under the content for the bottom nav now adds the system bar inset; side insets in landscape; toasts sit above both.
- **Dialogs**: the bottom padding was lost (`pb-safe` replaced `p-6`), so buttons touched the edge; dialogs now keep it plus the inset and fit short screens.
- **Landscape**: compact bottom nav (it took ~25% of the height), compact onboarding and gift scene.
- Goals calendar header overflowing at 320 px; focus illustration pushing the start button off short screens; Tasks header and cards on small phones.
- **Dark mode**: task cards were unreadable (contrast 1.03:1); logo cards, chips, priorities, reward coins, focus title and onboarding text now meet contrast.
- Small text buttons ("See all", sound "Test", Premium legal links) have touch areas of at least 44 px.

### Added
- **Responsive audit** (`npm run test:responsive`, CI job `responsive`): every screen, 8 dialogs and the keyboard at 10 sizes from 320×568 to 1920×1080 plus 4 landscape sizes, light/dark, pt-BR/en-GB, with screenshots (docs/RESPONSIVE.md).
- **Layout check inside the Android app** on the emulator (Android 14 Pixel 6 and Android 15 small phone with enforced edge-to-edge): system bars, bottom nav, real keyboard, landscape and dark mode, read from the accessibility tree (WebView debugging stays off).

## [1.2.1] — 2026-12-06 — Notifications, pop-ups, quality & security
### Added
- **Update check for test APKs**: reads the public releases of `VitorDutraMelo/focus-coffee-downloads` (no credentials), compares versions properly (stable/beta), offers only newer versions from official addresses, shows a pop-up with current/new version and notes ("Update now" / "Later"), never during focus, never forced, never repeated for a version put off with "Later", fails silently offline (docs/UPDATES.md). Google Play / App Store builds only update through the store.
- **Settings → About Focus Coffee**: installed version, build, channel, check for updates, what's new, privacy, terms, support and "copy app information" for bug reports.
- Pop-ups for **Premium ended** and **new version available**; toast when an item is **unlocked** in the shop; sounds for **session start** and **café evolution**.
- **Emulator smoke test** in CI (Android 14: install, launch, restart, update over the app keeping its data) and publishing of the test APK in the public downloads repository (`DOWNLOADS_PUBLISH_TOKEN`).
- Proprietary licence (`LICENSE`) and `THIRD_PARTY_NOTICES.md`; docs/SECURITY.md, docs/PRIVATE_REPO.md, docs/PLAY_TESTING.md, docs/IOS.md, docs/TESTING.md.
- **Task reminders**: tasks can have a time on their date; the Android app reminds you then (open tasks only, next 30 days, up to 24 at a time).
- **Quiet hours** (can cross midnight) for non-essential reminders (daily and goal); timer alerts and task times still arrive.
- **Vibration** setting and distinct sounds for focus end, break end, rewards and achievements. Sounds and vibration follow the phone's silent/vibrate mode and Do Not Disturb (new small native plugin `FocusDevice`; `VIBRATE` is a normal permission, never asked).
- **Test notification** button; Settings warns when notifications are blocked in Android settings or battery use is restricted, with a button to the system screen.
- **Pop-up queue**: one pop-up at a time in a fixed order, never on top of a dialog the user opened; toasts one at a time. New pop-ups: break over (now on any screen, with the mascot), level up earned from missions, Premium/pack purchase done; "mission complete" toast; store messages (restored, payment errors) now appear on any screen.
- **Persistent test signing key** for the test APK, rebuilt in CI from the `FC_TEST_KEY_SEED` secret, so future test APKs install over the previous one without uninstalling (docs/ANDROID.md).
- docs/NOTIFICATIONS.md: behaviour in every situation (open, background, locked, offline, closed, reboot, force stop, denied permission) and what still needs a real-device test.

### Security
- **Google Play builds never unlock a purchase without the verification server's confirmation**, acknowledge only confirmed purchases and keep purchases unavailable while the server is not configured. Test APKs keep a provisional unlock of at most 3 days counted from Google's purchase time, so restarting, blocking the network or reinstalling cannot renew it.
- Full-history credential scan: nothing found. Dev dependency `tar` upgraded (override) — `npm audit`: 0 vulnerabilities. CI now runs `npm audit` and fails if the public build contains source maps, internal files or keys.
- Links opened by the app are limited to https on official hosts (same list in TypeScript and Java, tested).

### Fixed
- Offline start could fail behind servers that send `Vary: Origin` (the service worker now ignores `Vary` for its own cached files).
- Notification syncs now run in order and cancel everything the app still has pending, so a cancelled or paused session can never keep an alert and nothing is scheduled twice.
- The timer alert is scheduled as soon as the app is hidden (page visibility), a little earlier than before.
- Timer sounds no longer play late when the app is reopened after the system notification already announced the end.
- A pack bought from the Shop tab now shows its confirmation (before, store messages only appeared on the Premium screen).

### Changed
- Settings additions are stored inside the existing notification preferences (no schema change, schema stays v4); old saves and backups load with safe defaults.
- Android versionCode 10201, versionName 1.2.1.

## [1.2.0] — 2026-12-05 — Monetization Edition
### Added
- **Focus Coffee Premium** (Google Play subscription `premium`, base plans `monthly` £2.99 and `yearly` £24.99 reference prices; the localised Google Play price is always shown when available): no ads, the exclusive Starlight collection (5 items) and +10% coins per completed focus session. New Premium screen, crown entry in the navigation and Home, Premium tab in the shop, manage/restore in Settings.
- **4 theme packs** (one-time products `pack_japanese`, `pack_london`, `pack_christmas`, `pack_luxury`): Japanese Coffee, London Coffee, Christmas Coffee and Luxury Coffee, 5 original items each.
- **Google Play Billing**: own Capacitor plugin on Play Billing Library 9.1 (products, purchase, pending purchases, restore, acknowledge, manage subscription).
- **Purchase verification**: the Cloudflare Worker now serves `/api/verify`, which checks purchase tokens with the Google Play Developer API using a service account stored as a Cloudflare secret, and acknowledges them. Works without the server too (provisional unlock, re-checked later).
- **AdMob** (via `@capacitor-community/admob`) with Google UMP consent: an optional rewarded video is the only ad (+25 coins, up to 5 per day, never offered during a focus session, never for Premium). No interstitial, banner or app-open ads. Ad privacy choices in Settings.
- Tests for entitlements, paid-item access and revocation, Premium bonus, ad limits and pacing, schema v4, backup stripping, client and server verification.

### Changed
- Data schema v4 (additive: empty entitlements and ad counters; nothing is removed).
- Privacy policy, terms, Data safety, content rating and store listings updated for ads and purchases.
- Android versionCode 10200, versionName 1.2.0.

### Security
- Without a server answer, a purchase unlocks for at most 3 days at a time; when the server is set up but unreachable, only recent or previously verified purchases are honoured.
- The device acknowledges genuine purchases too, so a server failure never leads to an automatic Google refund.
- Premium-only items are removed as soon as Premium expires, even while the app is open.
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
