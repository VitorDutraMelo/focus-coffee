# Project Status — Focus Coffee V1.2.2 (Mobile responsiveness)

_Last updated: 2026-12-07_

## Summary
V1.2.2 fixes the layout on every screen size (320×568 to 1920×1080, landscape, light/dark, pt-BR/en-GB): no horizontal scroll with long names, nothing behind the Android status or navigation bar, dialogs that fit short screens, compact landscape, readable dark-mode tasks, contrast and touch areas. Verified by a Playwright audit of every screen and dialog (46/46) and by a layout check inside the compiled app on Android 14 and 15 emulators; not yet on a real phone. Details: docs/RESPONSIVE.md.

V1.2.1 final: update check for test APKs through the public downloads repository, Settings → About, Premium-ended and update pop-ups, commercial purchase policy (Google Play builds never unlock without server proof), security audit (docs/SECURITY.md), emulator smoke test in CI, proprietary licence and third-party notices, and preparation to make the code repository private (docs/PRIVATE_REPO.md), for Google Play closed testing (docs/PLAY_TESTING.md) and iOS (docs/IOS.md, not ready). What is tested where: docs/TESTING.md.

V1.2.1 audits notifications and pop-ups: task reminders with a time, quiet hours, vibration and distinct sounds that follow silent mode and Do Not Disturb, a test-notification button, ordered notification syncs that never keep alerts of cancelled sessions or schedule twice, a single pop-up queue, and a persistent test signing key for the test APK. Behaviour per situation and what is verified where: docs/NOTIFICATIONS.md.

V1.2 adds Premium (Google Play subscription, £2.99/month or £24.99/year reference), 4 paid theme packs (Japanese, London, Christmas, Luxury Coffee), optional rewarded videos only (AdMob, UMP consent, 5 a day, never during focus) and server-side purchase verification in the existing Cloudflare Worker. Commercial setup that needs the owner's accounts is listed below and in docs/MONETIZATION.md; until it is done the app uses Google's test ad ids and unlocks purchases provisionally.

V1.1 is implemented. Lint, type check, 139 automated tests and the production web build pass. The Android debug APK, release AAB and release APK are built and verified in GitHub Actions (targetSdk 36, versionCode 10100). Web deploys automatically to the Cloudflare Worker `focus-coffee` on every push to `main`.

## Done
| Block | Status |
|---|---|
| A — Cozy experience (polish, living café, ambient sounds, dark mode) | ✅ |
| B — Gamification (goals, missions, 5 stages, 60+ items, customisation, 29 achievements) | ✅ |
| C — Productivity (Pomodoro / Deep / custom, auto cycles, stats, backup v2, safety copies) | ✅ |
| D — Android (Capacitor 9, notifications, back button, edge-to-edge, splash, icons, CI APK/AAB) | ✅ built and verified in CI · ⏳ real-device test pending |
| E — Google Play material (icon, feature graphic, screenshots, listings, privacy, terms, Data safety, rating) | ✅ |
| Monetisation (V1.2) — Premium, theme packs, Play Billing plugin, Worker verification, AdMob + UMP | ✅ code and tests · ⏳ Play Console products, service account, AdMob ids (owner) |
| Notifications & pop-ups (V1.2.1) — task reminders, quiet hours, vibration, test button, pop-up queue, persistent test key | ✅ code and automated tests · ⏳ real-device test (docs/ANDROID.md checklist), `FC_TEST_KEY_SEED` secret (owner) |
| Quality & security (V1.2.1) — updates, About, purchase policy, audit, emulator CI, licence, downloads repo | ✅ code, tests, browser checks · ⏳ downloads repo public + `DOWNLOADS_PUBLISH_TOKEN` (owner) |
| Responsiveness (V1.2.2) — every screen and dialog at 14 sizes, safe areas, keyboard, landscape, dark-mode contrast | ✅ browser audit 46/46 · emulator layout check (docs/RESPONSIVE.md) · ⏳ real phone |

## Needs the owner
0. **Monetisation setup** (docs/MONETIZATION.md): create the `premium` subscription (base plans `monthly`, `yearly`) and the 4 packs in Play Console; payments profile; service-account JSON as the Cloudflare secret `GOOGLE_SERVICE_ACCOUNT`; AdMob app, 1 rewarded ad unit and GDPR message; GitHub variables `FC_ADMOB_APP_ID`, `VITE_ADMOB_REWARDED_ID`, `VITE_API_BASE`; redo Data safety and declare "Contains ads" (store/DATA_SAFETY.md). Purchases must be tested through a Play testing track with licence testers (the debug APK has another app id, so billing does not work there).
0a. **Downloads repository**: `VitorDutraMelo/focus-coffee-downloads` exists (created private, with README, images, tester guide and issue templates) — switch it to **Public** and add the `DOWNLOADS_PUBLISH_TOKEN` secret (docs/PRIVATE_REPO.md). Then publish Release v1.2.2.
0b. **Test key**: add the `FC_TEST_KEY_SEED` secret (docs/ANDROID.md → *Chave de teste persistente*) so test APKs update without uninstalling.
1. **Upload key**: create it locally and add the 4 GitHub secrets (docs/ANDROID.md). Until then the release AAB is unsigned.
2. **Real-device test** of the debug APK, locked screen included (checklist in docs/ANDROID.md). Not done yet — only CI checks ran.
3. **Google Play Console**: developer account, create the app (confirms `com.focuscoffee.app` is free), fill the listing with `store/`, Data safety and content rating, internal testing track first.
4. **Public URL**: confirm the Worker's address (Cloudflare → Workers & Pages → focus-coffee) and use `<URL>/legal/privacy.html` as the privacy policy URL.
5. **Support e-mail** for the store listing (testers use the downloads repository's issues meanwhile).
6. **Make the code repository private** only after the checklist in docs/PRIVATE_REPO.md.

## Known limitations
- **Subscription status** is re-checked on launch and hourly while in use (no real-time developer notifications); refunds show up at the next check.
- **No sync** between devices; data lives on the device. Use backups.
- **Web notifications** only work while the page is open (it may be in the background) and can be up to a minute late; daily, goal and task reminders exist only in the Android app. Android 12+ may deliver alerts a little late unless *Alarms & reminders* is allowed (the app shows how). **Force stop** cancels all alerts until the app is opened again (Android rule).
- **Device clock**: the timer and the provisional purchase window trust the device clock.
- **iOS**: not built yet (docs/IOS.md).
- Data stored on the device can be edited by someone with root or developer tools (affects only their own device; paid content in Google Play builds still needs server proof).
- No tablet screenshots (optional on Play).
