# Project Status — Focus Coffee V1.0

_Last updated: 2026-12-04_

## Summary
V1.0 is feature-complete. Lint, type check, 65 automated tests and the production build pass locally.

## Done
| Area | Status |
|---|---|
| Architecture, design system, original artwork | ✅ |
| Onboarding (5 steps, first use only, replayable) | ✅ |
| Home / café scene with layered equipped items | ✅ |
| Focus timer (presets, custom, pause/resume/cancel, breaks, sound, notifications, history, task link, recovery) | ✅ |
| Economy (wallet, transactions, XP, levels, no negative balance, no duplicate rewards) | ✅ |
| Tasks (CRUD, categories, priority, deadline, filters) | ✅ |
| Shop (27 items, 8 categories, buy/equip/swap, preview) | ✅ |
| Profile (stats, weekly chart, 8 achievements) | ✅ |
| Settings (profile, language, sound, notifications, backup, reset) | ✅ |
| i18n pt-BR / en-GB (centralised, type-checked) | ✅ |
| IndexedDB, migrations, validated backups, snapshots, multi-tab protection | ✅ |
| PWA (manifest, service worker, icons, offline, safe areas, update prompt) | ✅ |
| Responsive (phone, tablet, desktop side navigation) | ✅ |
| Tests, lint, type check, build | ✅ |
| Documentation | ✅ |
| CI + GitHub Pages workflow | ✅ (runs once the repository exists on GitHub) |

## Pending / next
- Create the GitHub repository and enable Pages (needs the owner's GitHub access — see README → Deploy).
- Test on real devices (Android Chrome, iOS Safari installed PWA).
- Optional: Lighthouse PWA/performance audit after deployment.

## Known limitations
- **No sync** between devices; data lives only in this browser. Clearing site data or uninstalling can erase progress without a backup.
- **Background notifications** are best effort: without a push server the browser may not wake the page exactly at the end time while the phone is locked (especially on iOS). The session is always credited correctly as soon as the app is opened again, and a notification/chime plays if the page is alive.
- **Device clock**: the timer trusts the device clock; changing the system time can affect a running session.
- **iOS** may clear data of websites that are not added to the Home Screen after weeks without use; installing the PWA and exporting backups is recommended.
- Large JS bundle (~160 KB gzip) mainly due to React + Framer Motion; acceptable for V1.
