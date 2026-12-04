# Project Status — Focus Coffee V1.1 (Google Play Edition)

_Last updated: 2026-12-04_

## Summary
V1.1 is implemented. Lint, type check, 139 automated tests and the production web build pass. The Android debug APK, release AAB and release APK are built and verified in GitHub Actions (targetSdk 36, versionCode 10100). Web deploys automatically to the Cloudflare Worker `focus-coffee` on every push to `main`.

## Done
| Block | Status |
|---|---|
| A — Cozy experience (polish, living café, ambient sounds, dark mode) | ✅ |
| B — Gamification (goals, missions, 5 stages, 60+ items, customisation, 29 achievements) | ✅ |
| C — Productivity (Pomodoro / Deep / custom, auto cycles, stats, backup v2, safety copies) | ✅ |
| D — Android (Capacitor 9, notifications, back button, edge-to-edge, splash, icons, CI APK/AAB) | ✅ built and verified in CI · ⏳ real-device test pending |
| E — Google Play material (icon, feature graphic, screenshots, listings, privacy, terms, Data safety, rating) | ✅ |
| Monetisation | Prepared only: nothing locked, no payments, ads or subscriptions |

## Needs the owner
1. **Upload key**: create it locally and add the 4 GitHub secrets (docs/ANDROID.md). Until then the release AAB is unsigned.
2. **Real-device test** of the debug APK, locked screen included (checklist in docs/ANDROID.md). Not done yet — only CI checks ran.
3. **Google Play Console**: developer account, create the app (confirms `com.focuscoffee.app` is free), fill the listing with `store/`, Data safety and content rating, internal testing track first.
4. **Public URL**: confirm the Worker's address (Cloudflare → Workers & Pages → focus-coffee) and use `<URL>/legal/privacy.html` as the privacy policy URL.
5. **Support e-mail** for the store listing (the pages point to GitHub Issues meanwhile).

## Known limitations
- **No sync** between devices; data lives on the device. Use backups.
- **Web notifications** are best effort when the tab is in the background; the Android app uses scheduled local notifications instead. Android 12+ may deliver them a little late unless *Alarms & reminders* is allowed (the app shows how).
- **Device clock**: the timer trusts the device clock.
- No tablet screenshots (optional on Play).
