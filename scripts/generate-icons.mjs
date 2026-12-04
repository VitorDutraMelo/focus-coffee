// Rasterises the brand SVGs in assets/brand into the PNG icons the PWA needs.
// Uses Playwright's Chromium (no image libraries required): `npm run icons`.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'icons');
mkdirSync(out, { recursive: true });

const jobs = [
  ['icon-any.svg', 'icon-192.png', 192, true],
  ['icon-any.svg', 'icon-512.png', 512, true],
  ['icon-maskable.svg', 'icon-maskable-512.png', 512, false],
  ['icon-maskable.svg', 'icon-maskable-192.png', 192, false],
  ['icon-full.svg', 'apple-touch-icon.png', 180, false],
  ['icon-any.svg', 'favicon-32.png', 32, true],
];

// Falls back to a globally installed Playwright (resolved through NODE_PATH).
const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [src, dest, size, transparent] of jobs) {
  const svg = readFileSync(join(root, 'assets', 'brand', src), 'utf8');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
  );
  await page.screenshot({ path: join(out, dest), omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('wrote', dest);
}
await browser.close();
