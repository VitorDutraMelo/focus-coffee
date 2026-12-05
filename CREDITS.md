# Credits and Licences

## Artwork
All illustrations, icons, the logo, the app icon, the "Mocha" cat mascot, the barista characters, the café scene, shop items, task illustrations and achievement badges were **created originally for Focus Coffee** as SVG code in this repository (`src/art/`, `assets/brand/`). No third-party images, stock art or AI-generated raster images are included. The visual direction follows the project's official reference image provided by the project owner.

Sounds — chimes (`src/lib/sound.ts`) and ambient soundscapes (`src/lib/ambient/`) — are **original**, synthesised at runtime with the Web Audio API; no audio files, samples or third-party music are used.

Store graphics (`store/`) and Android icons/splash are generated from the same original artwork (`scripts/generate-android-assets.mjs`, `scripts/generate-store-graphics.mjs`); screenshots are real app screens.

The 20 paid items (3 theme packs and 5 Premium items, V1.2) are original vector artwork drawn in code for this project, like the rest of the café.

## Fonts
- **Fredoka** — © The Fredoka Project Authors, SIL Open Font License 1.1 (via `@fontsource/fredoka`).
- **Nunito** — © The Nunito Project Authors, SIL Open Font License 1.1 (via `@fontsource/nunito`).
Both are bundled with the app (no external requests) and may be used commercially under the OFL.

## Open-source libraries
Capacitor and its official plugins — app, filesystem, local-notifications, share, splash-screen (MIT) · @capacitor-community/admob (MIT), which bundles the Google Mobile Ads SDK and User Messaging Platform (Google terms) · Google Play Billing Library (Android Software Development Kit Licence) · React, React DOM (MIT) · Framer Motion (MIT) · idb (ISC) · Vite (MIT) · Tailwind CSS (MIT) · TypeScript (Apache-2.0) · Vitest (MIT) · Testing Library (MIT) · fake-indexeddb (Apache-2.0) · ESLint (MIT). See each package's licence in `node_modules`.
