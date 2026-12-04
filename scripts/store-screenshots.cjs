// Captures the Google Play phone screenshots from the real production build with sample data.
// Needs the build served locally: `npm run build` then `npx vite preview --port 4173`.
// Output: 1080x2160 (360x720 @3x), 8 screens per language.
const { chromium } = require('playwright');
const BASE = 'http://localhost:4173/';
const OUT = require('path').join(__dirname, '..', 'store', 'screenshots') + '/';
const MIN = 60000, DAY = 86400000;
const clock = new Date(2026, 11, 4, 10, 10, 0).getTime();
const now = clock;
const iso = (d) => { const x = new Date(now + d * DAY); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const L = {
  'pt-BR': { name: 'Ana', cafe: 'Grão Aconchegante', tasks: ['Finalizar proposta do projeto', 'Revisar anotações para a prova', 'Treino de 30 minutos', 'Planejar a semana'] },
  'en-GB': { name: 'Ana', cafe: 'The Cosy Bean', tasks: ['Finish the project proposal', 'Revise notes for the exam', '30-minute workout', 'Plan the week'] },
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
  const owned = ['table-oak','chair-wood','plant-sprout','light-bulb','machine-drip','decor-chalkboard','wall-cream','floor-oak','plant-monstera','light-string','machine-espresso','plant-hanging','chair-armchair','table-marble','sofa-blue','rug-classic','shelf-mugs','frame-landscape','acc-candles','wall-mint','shelf-jars','decor-bookshelf'];
  return {
    onboarded: true, profile: { name: L[locale].name, cafeName: L[locale].cafe, characterId: 'mia', createdAt: now - 45 * DAY },
    settings: { locale, sound: false, notifications: false, theme: 'system' },
    xp: 9400, wallet: { balance: 1840, totalEarned: 7640, totalSpent: 5800 },
    transactions: [{ id: 'x', type: 'spend', amount: 800, reason: 'purchase', refId: 'chair-armchair', at: now - DAY }],
    cafe: { owned, equipped: { tables: 'table-marble', chairs: 'chair-armchair', plants: 'plant-monstera', lighting: 'light-string', machines: 'machine-espresso', decor: 'decor-bookshelf', walls: 'wall-mint', floors: 'floor-oak', sofas: 'sofa-blue', rugs: 'rug-classic', shelves: 'shelf-mugs', frames: 'frame-landscape', accessories: 'acc-candles' } },
    tasks, sessions, activeTimer: null,
    achievements: { firstCoffee: now - 40 * DAY, productiveDay: now - 30 * DAY, cozyUpgrade: now - 25 * DAY, onFire: now - 10 * DAY, coffeeLover: now - 8 * DAY },
    bestStreak: 12, pendingReward: null, pendingAchievements: [], ...over,
  };
}
async function seed(page, s) {
  await page.evaluate(async (s) => { await new Promise((res, rej) => { const r = indexedDB.open('focus-coffee', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.put({ schemaVersion: 1, revision: 1, savedAt: Date.now(), state: s }, 'state'); tx.oncomplete = () => { r.result.close(); res(); }; tx.onerror = rej; }; }); }, s);
}
const timer = { id: 'run', kind: 'focus', minutes: 25, startedAt: now - 7 * MIN - 23000, pausedAt: null, pausedTotalMs: 0, taskId: 't1', mode: 'pomodoro', cycle: 1 };
const JOBS = [
  { name: '1-home', route: 'home' },
  { name: '2-focus', route: 'focus', over: { activeTimer: timer } },
  { name: '3-shop', route: 'shop' },
  { name: '4-goals', route: 'goals' },
  { name: '5-missions', route: 'missions' },
  { name: '6-stats', route: 'stats' },
  { name: '7-customize', route: 'customize' },
  { name: '8-night', route: 'home', dark: true, hour: 21 },
];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const locale of Object.keys(L)) {
    for (const j of JOBS) {
      const ctx = await b.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3, locale, colorScheme: j.dark ? 'dark' : 'light', reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(j.name + ': ' + e.message));
      p.on('console', (m) => m.type() === 'error' && errs.push(j.name + ': ' + m.text()));
      const t = new Date(clock); if (j.hour !== undefined) t.setHours(j.hour, 10);
      await p.clock.install({ time: t });
      await p.goto(BASE + '#/' + j.route);
      await seed(p, state(locale, j.over || {}));
      await p.reload();
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}${locale}/${j.name}.png` });
      await ctx.close();
    }
  }
  console.log('errors', errs);
  await b.close();
})();
