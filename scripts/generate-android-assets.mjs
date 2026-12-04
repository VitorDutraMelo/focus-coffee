// Rasterises the brand mug (assets/brand) into every Android resource the app needs:
// legacy + round launcher icons, adaptive icon foreground, monochrome (themed) icon,
// the notification small icon and splash images. Uses Playwright's Chromium:
// `npm run android:assets` (run `npx cap sync android` afterwards).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = join(root, 'android', 'app', 'src', 'main', 'res');
const brand = (f) => readFileSync(join(root, 'assets', 'brand', f), 'utf8');

const maskable = brand('icon-maskable.svg');
const open = '<g transform="translate(16 17) scale(0.74)">';
const MUG = maskable.slice(maskable.indexOf(open) + open.length, maskable.lastIndexOf('</g>'));
const GRADIENT = '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3DA2FF"/><stop offset="1" stop-color="#1272E0"/></linearGradient>';

// The mug artwork spans roughly x 22–108, y 11–108 of its 120-unit box (centre ≈ 65, 59).
const place = (box, height) => {
  const s = height / 97;
  return `translate(${box / 2 - 65 * s} ${box / 2 - 59.5 * s}) scale(${s})`;
};

// Adaptive icon layers are 108dp; the visible safe zone is the central 66dp circle.
const foreground = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="${place(108, 52)}">${MUG}</g></svg>`;

// Single-colour silhouette (monochrome launcher layer and notification icon).
const silhouette = (fill) => `
  <mask id="face"><rect x="-20" y="-20" width="160" height="160" fill="#fff"/>
    <ellipse cx="44" cy="70" rx="4.5" ry="5.5" fill="#000"/><ellipse cx="68" cy="70" rx="4.5" ry="5.5" fill="#000"/>
    <path d="M50 76q6 6 12 0" fill="none" stroke="#000" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="57" cy="44" rx="27" ry="5" fill="#000"/></mask>
  <g fill="none" stroke="${fill}" stroke-width="6" stroke-linecap="round"><path d="M50 30c-6-6 6-10 0-17"/><path d="M64 28c-6-6 6-10 0-17"/>
    <path d="M88 58c14 0 18 8 16 16-2 9-10 13-20 12" stroke-width="8"/></g>
  <g mask="url(#face)" fill="${fill}"><path d="M22 44h70v22c0 20-15 34-35 34S22 86 22 66z"/><ellipse cx="57" cy="44" rx="35" ry="10"/></g>
  <ellipse cx="60" cy="104" rx="40" ry="5" fill="${fill}"/>`;
const monochrome = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="${place(108, 52)}">${silhouette('#fff')}</g></svg>`;
// Notification icons: 24dp, content kept within the central 20dp.
const statIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="translate(${12 - 63 * (20 / 97)} ${12 - 59.5 * (20 / 97)}) scale(${20 / 97})">${silhouette('#fff')}</g></svg>`;

const legacy = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs>${GRADIENT}</defs><rect x="6" y="6" width="96" height="96" rx="22" fill="url(#bg)"/><g transform="${place(108, 66)}">${MUG}</g></svg>`;
const round = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs>${GRADIENT}</defs><circle cx="54" cy="54" r="48" fill="url(#bg)"/><g transform="${place(108, 62)}">${MUG}</g></svg>`;
const splash = (w, h) => {
  const m = Math.min(w, h) * 0.42;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs>${GRADIENT}</defs><rect width="${w}" height="${h}" fill="url(#bg)"/><g transform="translate(${w / 2 - m / 2} ${h / 2 - m / 2})"><g transform="${place(m, m * 0.8)}">${MUG}</g></g></svg>`;
};

const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const jobs = [];
for (const [d, k] of Object.entries(DENS)) {
  jobs.push([legacy, `mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k]);
  jobs.push([round, `mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k]);
  jobs.push([foreground, `mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k]);
  jobs.push([monochrome, `mipmap-${d}/ic_launcher_monochrome.png`, 108 * k, 108 * k]);
  jobs.push([statIcon, `drawable-${d}/ic_stat_focus.png`, 24 * k, 24 * k]);
}
const SPLASH = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
for (const [d, [w, h]] of Object.entries(SPLASH)) {
  jobs.push([splash(w, h), `drawable-port-${d}/splash.png`, w, h]);
  jobs.push([splash(h, w), `drawable-land-${d}/splash.png`, h, w]);
}
jobs.push([splash(480, 320), 'drawable/splash.png', 480, 320]);

const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [svg, dest, w, h] of jobs) {
  await page.setViewportSize({ width: Math.round(w), height: Math.round(h) });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${w}" height="${h}" `)}</body></html>`);
  mkdirSync(dirname(join(res, dest)), { recursive: true });
  await page.screenshot({ path: join(res, dest), omitBackground: true, clip: { x: 0, y: 0, width: Math.round(w), height: Math.round(h) } });
}
await browser.close();

// Adaptive icon: gradient background (vector), PNG foreground, monochrome layer for themed icons.
writeFileSync(join(res, 'drawable', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient android:type="linear" android:startX="54" android:startY="0" android:endX="54" android:endY="108">
                <item android:offset="0" android:color="#FF3DA2FF" />
                <item android:offset="1" android:color="#FF1272E0" />
            </gradient>
        </aapt:attr>
    </path>
</vector>
`);
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />
</adaptive-icon>
`;
writeFileSync(join(res, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptive);
writeFileSync(join(res, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptive);
console.log(`wrote ${jobs.length} images`);
