// Captures the README images from the real production build (V1.2) with sample data.
// Needs the build served locally: `npm run build` then `npx vite preview --port 4173`.
// Output: docs/assets/readme/<locale>/*.png (phone screens), docs/assets/readme/cafes/*.png
// (themed café scenes) and raw frames for the demo GIF. Run the whole pipeline with scripts/readme-assets.sh.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const BASE = 'http://localhost:4173/';
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'readme') + '/';
const MIN = 60000, DAY = 86400000;
const clock = new Date(2026, 11, 4, 10, 10, 0).getTime();
const now = clock;
const iso = (d) => { const x = new Date(now + d * DAY); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const L = {
  'pt-BR': { name: 'Ana', cafe: 'Grão Aconchegante', tasks: ['Finalizar proposta do projeto', 'Revisar anotações para a prova', 'Treino de 30 minutos', 'Planejar a semana'] },
  'en-GB': { name: 'Ana', cafe: 'The Cosy Bean', tasks: ['Finish the project proposal', 'Revise notes for the exam', '30-minute workout', 'Plan the week'] },
};
const FREE_EQUIPPED = { tables: 'table-marble', chairs: 'chair-armchair', plants: 'plant-monstera', lighting: 'light-string', machines: 'machine-espresso', decor: 'decor-bookshelf', walls: 'wall-mint', floors: 'floor-oak', sofas: 'sofa-blue', rugs: 'rug-classic', shelves: 'shelf-mugs', frames: 'frame-landscape', accessories: 'acc-candles' };
const THEMES = {
  japanese: { tables: 'table-sakura', plants: 'plant-sakura', lighting: 'light-sakura', walls: 'wall-sakura', rugs: 'rug-sakura' },
  london: { walls: 'wall-london', lighting: 'light-gaslamp', accessories: 'acc-teaset', frames: 'frame-clocktower', decor: 'decor-umbrellas' },
  christmas: { decor: 'decor-fireplace', plants: 'plant-pine', lighting: 'light-icicle', walls: 'wall-winter', sofas: 'sofa-plaid' },
  luxury: { machines: 'machine-gold', chairs: 'chair-royal', tables: 'table-crystal', floors: 'floor-goldmarble', accessories: 'acc-goldcat' },
  starlight: { walls: 'wall-galaxy', floors: 'floor-moon', lighting: 'light-planets', accessories: 'acc-telescope', frames: 'frame-constellation' },
};
function state(locale, over = {}) {
  const sessions = []; let i = 0;
  for (let d = 40; d >= 0; d--) {
    if (d % 9 === 4 && d > 14) continue;
    const n = d === 0 ? 2 : 1 + ((d * 7) % 3);
    for (let k = 0; k < n; k++) {
      const m = [25, 50, 25, 60][(d + k) % 4];
      const day = new Date(now - d * DAY); day.setHours(0, 0, 0, 0);
      const end = d === 0 ? now - (30 + k * 70) * MIN : day.getTime() + (9 + k * 4) * 3600000 + ((d * 13) % 50) * MIN;
      sessions.push({ id: 's' + i++, kind: 'focus', minutes: m, startedAt: end - m * MIN, endedAt: end, status: 'completed', taskId: ['t1', 't2', null][k % 3], coins: 0, xp: m, mode: 'pomodoro' });
    }
  }
  const tt = L[locale].tasks;
  const tasks = [
    { id: 't1', title: tt[0], category: 'work', priority: 'high', dueDate: iso(2), done: false, createdAt: now, completedAt: null, focusMinutes: 150 },
    { id: 't2', title: tt[1], category: 'study', priority: 'medium', dueDate: iso(4), done: false, createdAt: now, completedAt: null, focusMinutes: 75 },
    { id: 't3', title: tt[2], category: 'personal', priority: 'low', dueDate: null, done: false, createdAt: now, completedAt: null, focusMinutes: 0 },
    { id: 't4', title: tt[3], category: 'personal', priority: 'medium', dueDate: null, done: true, createdAt: now, completedAt: now, focusMinutes: 25 },
  ];
  const owned = ['table-oak', 'chair-wood', 'plant-sprout', 'light-bulb', 'machine-drip', 'decor-chalkboard', 'wall-cream', 'floor-oak', 'plant-monstera', 'light-string', 'machine-espresso', 'plant-hanging', 'chair-armchair', 'table-marble', 'sofa-blue', 'rug-classic', 'shelf-mugs', 'frame-landscape', 'acc-candles', 'wall-mint', 'shelf-jars', 'decor-bookshelf'];
  return {
    onboarded: true, profile: { name: L[locale].name, cafeName: L[locale].cafe, characterId: 'mia', createdAt: now - 45 * DAY },
    settings: { locale, sound: false, notifications: false, theme: 'system' },
    xp: 9400, wallet: { balance: 1840, totalEarned: 7640, totalSpent: 5800 },
    transactions: [{ id: 'x', type: 'spend', amount: 800, reason: 'purchase', refId: 'chair-armchair', at: now - DAY }],
    cafe: { owned, equipped: { ...FREE_EQUIPPED } },
    tasks, sessions, activeTimer: null,
    achievements: { firstCoffee: now - 40 * DAY, productiveDay: now - 30 * DAY, cozyUpgrade: now - 25 * DAY, onFire: now - 10 * DAY, coffeeLover: now - 8 * DAY },
    bestStreak: 12, pendingReward: null, pendingAchievements: [], ...over,
  };
}
// Sample data only, in this browser profile. Schema v4 so that sample entitlements survive loading.
async function seed(page, s) {
  await page.evaluate(async (s) => { await new Promise((res, rej) => { const r = indexedDB.open('focus-coffee', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ schemaVersion: 4, revision: 1, savedAt: Date.now(), state: s }, 'state'); tx.oncomplete = () => { r.result.close(); res(); }; tx.onerror = rej; }; }); }, s);
}
const allPaid = { premium: { active: true, plan: 'yearly', until: now + 365 * DAY, autoRenewing: true }, packs: ['pack_japanese', 'pack_london', 'pack_christmas', 'pack_luxury'], provisional: [], checkedAt: now };
const timer = { id: 'run', kind: 'focus', minutes: 25, startedAt: now - 7 * MIN - 23000, pausedAt: null, pausedTotalMs: 0, taskId: 't1', mode: 'pomodoro', cycle: 1 };
const PHONE = [
  { name: 'home', route: 'home' },
  { name: 'focus', route: 'focus', over: { activeTimer: timer } },
  { name: 'tasks', route: 'tasks' },
  { name: 'shop', route: 'shop' },
  { name: 'customize', route: 'customize' },
  { name: 'profile', route: 'profile' },
  { name: 'stats', route: 'stats' },
  { name: 'premium', route: 'premium' },
  { name: 'dark', route: 'home', dark: true, hour: 21 },
];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const open = async (locale, { route, over = {}, dark = false, hour, viewport = { width: 390, height: 844 }, scale = 2 }) => {
    const ctx = await b.newContext({ viewport, deviceScaleFactor: scale, locale, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(route + ': ' + e.message));
    p.on('console', (m) => m.type() === 'error' && errs.push(route + ': ' + m.text()));
    const t = new Date(clock); if (hour !== undefined) t.setHours(hour, 10);
    await p.clock.install({ time: t });
    await p.goto(BASE + '#/' + route);
    await seed(p, state(locale, over));
    await p.reload();
    await p.waitForTimeout(1500);
    return { ctx, p };
  };
  for (const locale of Object.keys(L)) {
    fs.mkdirSync(OUT + locale, { recursive: true });
    for (const j of PHONE) {
      const { ctx, p } = await open(locale, j);
      await p.screenshot({ path: `${OUT}${locale}/${j.name}.png` });
      await ctx.close();
    }
    // Shop → Premium tab (packs).
    const { ctx, p } = await open(locale, { route: 'shop' });
    await p.locator('main').getByRole('button', { name: 'Premium', exact: true }).or(p.locator('main').getByRole('tab', { name: 'Premium' })).first().click();
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}${locale}/packs.png` });
    await ctx.close();
  }
  // Themed cafés (scene only, language-neutral).
  fs.mkdirSync(OUT + 'cafes', { recursive: true });
  for (const [name, items] of Object.entries({ cosy: {}, ...THEMES })) {
    const over = { entitlements: allPaid, cafe: { owned: state('en-GB').cafe.owned, equipped: { ...FREE_EQUIPPED, ...items } } };
    const { ctx, p } = await open('en-GB', { route: 'premium', over, hour: name === 'starlight' || name === 'christmas' ? 20 : 10, viewport: { width: 1100, height: 900 }, scale: 1.5 });
    await p.locator('div.overflow-hidden.rounded-\\[32px\\]').first().screenshot({ path: `${OUT}cafes/${name}.png` });
    await ctx.close();
  }
  // Demo GIF frames: home → start focus → timer running → shop → Premium tab.
  for (const locale of Object.keys(L)) {
    const dir = `${OUT}../../../.readme-frames/${locale}/`;
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale });
    const p = await ctx.newPage(); // sample date, but time flows normally: the timer really counts down
    await p.clock.install({ time: clock }); await p.clock.resume();
    await p.goto(BASE + '#/home'); await seed(p, state(locale)); await p.reload(); await p.waitForTimeout(1500);
    let n = 0;
    const shot = async (count = 1, gap = 120) => { for (let k = 0; k < count; k++) { await p.screenshot({ path: `${dir}${String(n++).padStart(4, '0')}.png` }); await p.waitForTimeout(gap); } };
    await shot(14);
    await p.goto(BASE + '#/focus'); await p.waitForTimeout(900); await shot(6);
    await p.getByRole('button', { name: /^(Iniciar|Start)/ }).first().click(); await p.waitForTimeout(600);
    for (let s = 0; s < 12; s++) { await shot(1, 0); await p.waitForTimeout(950); }
    await p.goto(BASE + '#/shop'); await p.waitForTimeout(1200); await shot(10);
    await p.locator('main').getByRole('button', { name: 'Premium', exact: true }).or(p.locator('main').getByRole('tab', { name: 'Premium' })).first().click(); await p.waitForTimeout(900); await shot(10);
    await p.mouse.wheel(0, 700); await p.waitForTimeout(900); await shot(12);
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
