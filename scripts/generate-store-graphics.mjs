// Google Play graphics: 512x512 app icon and 1024x500 feature graphics (pt-BR, en-GB).
// The café artwork in the feature graphic is cropped from the real Home screenshot
// (store/screenshots/<locale>/1-home.png). Run after the screenshots: `npm run store:graphics`.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'store', 'graphics');
const b64 = (p) => readFileSync(join(root, p)).toString('base64');
const font = (file, weight) =>
  `@font-face{font-family:Fredoka;font-weight:${weight};src:url(data:font/woff2;base64,${b64(`node_modules/@fontsource/fredoka/files/${file}`)}) format('woff2')}`;
const fonts = font('fredoka-latin-600-normal.woff2', 600) + font('fredoka-latin-700-normal.woff2', 700);
const icon = readFileSync(join(root, 'assets/brand/icon-maskable.svg'), 'utf8');

const TAG = {
  'pt-BR': ['Foque, ganhe moedas e', 'monte sua cafeteria aconchegante'],
  'en-GB': ['Focus, earn coins and', 'build your cosy café'],
};

const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));
const browser = await chromium.launch();
const page = await browser.newPage();

await page.setViewportSize({ width: 512, height: 512 });
await page.setContent(`<body style="margin:0">${icon.replace('<svg ', '<svg width="512" height="512" ')}</body>`);
await page.screenshot({ path: join(out, 'icon-512.png'), clip: { x: 0, y: 0, width: 512, height: 512 } });

for (const [locale, [l1, l2]] of Object.entries(TAG)) {
  const shot = b64(`store/screenshots/${locale}/1-home.png`);
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.setContent(`<html><head><style>${fonts}
    body{margin:0;width:1024px;height:500px;overflow:hidden;font-family:Fredoka;background:linear-gradient(160deg,#3DA2FF,#1272E0);position:relative}
    .txt{position:absolute;left:60px;top:0;bottom:0;width:440px;display:flex;flex-direction:column;justify-content:center;color:#fff}
    .brand{display:flex;align-items:center;gap:18px}
    .brand svg{width:96px;height:96px;border-radius:26px;box-shadow:0 10px 30px rgb(0 0 0/.18)}
    h1{font-size:64px;font-weight:700;margin:0;line-height:1}
    p{font-size:30px;font-weight:600;margin:28px 0 0;line-height:1.25;opacity:.96}
    .card{position:absolute;right:46px;top:50%;transform:translateY(-50%) rotate(2deg);width:440px;height:330px;border-radius:34px;border:8px solid #FFF8EE;overflow:hidden;box-shadow:0 18px 40px rgb(0 0 0/.25);background:#FFF8EE}
    .card div{width:100%;height:100%;background:url(data:image/png;base64,${shot}) no-repeat;background-size:466px auto;background-position:-22px -330px}
    .dot{position:absolute;border-radius:50%;background:rgb(255 255 255/.12)}
  </style></head><body>
    <span class="dot" style="width:260px;height:260px;left:-80px;bottom:-120px"></span>
    <span class="dot" style="width:140px;height:140px;left:430px;top:-60px"></span>
    <div class="txt"><div class="brand">${icon}<h1>Focus<br>Coffee</h1></div><p>${l1}<br>${l2}</p></div>
    <div class="card"><div></div></div>
  </body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, `feature-graphic-${locale}.png`), clip: { x: 0, y: 0, width: 1024, height: 500 } });
}
await browser.close();
console.log('store graphics written');
