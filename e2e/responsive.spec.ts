// V1.2.2 — responsive audit of every screen and the main dialogs, at the phone, tablet and desktop
// sizes the product must support, in light/dark and pt-BR/en-GB, plus landscape and an open
// on-screen keyboard (simulated by shrinking the viewport, as Android's adjustResize does).
// It fails on: horizontal scrolling, text or controls outside the screen, text cut off, controls
// covered by other elements or hidden under the bottom navigation, tap targets under 24 px and
// dialogs that do not fit and cannot scroll. Runs in Chromium (Android WebView, Chrome) and WebKit
// (Safari / iOS home-screen app). Screenshots go to e2e-output/screens/<browser>/.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { auditBottom, auditLayout, type Issue } from './audit';
import { envelope, richState, type Locale } from './states';
import { translate } from '../src/i18n';
import type { GameState, ThemePref } from '../src/domain/types';

export const VIEWPORTS: [number, number][] = [
  [320, 568], [360, 640], [360, 800], [375, 667], [390, 844], [393, 873], [412, 915], [430, 932], [768, 1024], [1920, 1080],
];
const LANDSCAPE: [number, number][] = [[568, 320], [640, 360], [844, 390], [915, 412]];
const ROUTES = ['home', 'tasks', 'focus', 'shop', 'customize', 'missions', 'goals', 'profile', 'stats', 'premium', 'settings'];
const COMBOS: { locale: Locale; theme: ThemePref }[] = [
  { locale: 'pt-BR', theme: 'light' },
  { locale: 'en-GB', theme: 'dark' },
];
const SHOT_SIZES = new Set(['320x568', '360x800', '390x844', '412x915', '768x1024', '1920x1080', '844x390']);
const MIN_TARGET = 24;
const SHOTS = () => `e2e-output/screens/${test.info().project.name}`;

async function seed(page: Page, state: GameState) {
  // Written from a static file of the same origin: a running app could save its own state over it
  // while unloading (WebKit does this later than Chromium).
  await page.goto('./favicon.svg');
  await page.evaluate(async (env) => {
    await new Promise<void>((res, rej) => {
      const r = indexedDB.open('focus-coffee', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => {
        const tx = r.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(env, 'state');
        tx.oncomplete = () => {
          r.result.close();
          res();
        };
        tx.onerror = () => rej(tx.error);
      };
      r.onerror = () => rej(r.error);
    });
  }, envelope(state));
}

async function open(page: Page, hash: string) {
  const fromApp = new URL(page.url()).pathname === new URL('./', page.url()).pathname;
  await page.goto(`./#/${hash}`);
  // A hash change inside the running app does not reload it; after seed() the goto is a fresh load
  // (loading twice would let start-up handling, such as "Premium ended", run on the first load).
  if (fromApp) await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700); // entrance animations
}

/**
 * Waits until nothing moves: entrance animations, steps sliding in, sheets rising. Position
 * sampling alone is not enough on a slow machine (headless WebKit may paint few frames, so two
 * samples can match mid-animation), so it also waits for the animation library's inline
 * transforms to reach their resting value and for every finite animation to finish.
 */
async function settle(page: Page) {
  await page
    .waitForFunction(
      () => {
        const moving = [...document.querySelectorAll<HTMLElement>('[style*="transform"]')].some((e) => {
          const v = e.style.transform;
          return v && v !== 'none' && !/^(translateX\(0(px)?\)|translateY\(0(px)?\)|scale\(1\)|\s)+$/.test(v);
        });
        const running = document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
        return !moving && !running;
      },
      undefined,
      { timeout: 8000, polling: 100 },
    )
    .catch(() => undefined); // decorative loops (e.g. a floating logo) are not waited for
  let last = '';
  for (let i = 0; i < 25; i++) {
    const now = await page.evaluate(() => {
      // Everything that carries text or acts, so content sliding in on its own is waited for too.
      const els = [...document.querySelectorAll('[role="dialog"], main, h1, h2, p, button, a, input')].slice(0, 150);
      return els.map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}`; }).join(';');
    });
    if (now === last) return;
    last = now;
    await page.waitForTimeout(200);
  }
}

async function check(page: Page, where: string, shot: string | null, issues: string[]) {
  await settle(page);
  const found: Issue[] = await page.evaluate(auditLayout, { minTarget: MIN_TARGET });
  if (shot) {
    mkdirSync(shot.slice(0, shot.lastIndexOf('/')), { recursive: true });
    await page.screenshot({ path: shot });
  }
  const bottom: Issue[] = (await page.locator('[role="dialog"]').count()) ? [] : await page.evaluate(auditBottom);
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const i of [...found, ...bottom]) issues.push(`${where} · ${i.kind} · ${i.what} · ${i.detail}`);
}

const t = (locale: Locale, key: string, p?: Record<string, string | number>) => translate(locale, key as never, p);

for (const [w, h] of [...VIEWPORTS, ...LANDSCAPE]) {
  for (const { locale, theme } of COMBOS) {
    const size = `${w}x${h}`;
    test(`screens ${size} ${locale} ${theme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale, colorScheme: theme === 'dark' ? 'dark' : 'light', hasTouch: w < 1000, isMobile: w < 1000 && w < h });
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const issues: string[] = [];
      const dir = SHOT_SIZES.has(size) ? `${SHOTS()}/${size}/${locale}-${theme}` : null;

      // Onboarding (fresh install).
      await page.goto('./');
      await page.waitForTimeout(900);
      await check(page, `${size} ${locale} onboarding`, dir && `${dir}/00-onboarding.png`, issues);

      await seed(page, richState(locale, theme));
      for (const [i, r] of ROUTES.entries()) {
        await open(page, r);
        await check(page, `${size} ${locale} ${theme} ${r}`, dir && `${dir}/${String(i + 1).padStart(2, '0')}-${r}.png`, issues);
      }
      expect(errors, 'page errors').toEqual([]);
      expect(issues, issues.join('\n')).toEqual([]);
      await ctx.close();
    });
  }
}

// Dialogs: every kind of modal at every size (light pt-BR and dark en-GB alternate by size).
for (const [idx, [w, h]] of [...VIEWPORTS, ...LANDSCAPE].entries()) {
  const { locale, theme } = COMBOS[idx % 2];
  const size = `${w}x${h}`;
  test(`dialogs ${size} ${locale} ${theme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale, colorScheme: theme === 'dark' ? 'dark' : 'light', hasTouch: w < 1000 });
    const page = await ctx.newPage();
    const issues: string[] = [];
    const dir = SHOT_SIZES.has(size) ? `${SHOTS()}/${size}/dialogs-${locale}-${theme}` : null;
    const base = richState(locale, theme);
    const now = Date.now();
    const scenarios: { name: string; state: GameState; route: string; act?: (p: Page) => Promise<void> }[] = [
      { name: 'reward', route: 'focus', state: { ...base, pendingReward: { sessionId: 's1', coins: 55, xp: 50, leveledUpTo: 7 } as never } },
      { name: 'achievement', route: 'home', state: { ...base, pendingAchievements: ['firstCoffee'] as never } },
      { name: 'celebration', route: 'home', state: { ...base, pendingCelebrations: [{ type: 'stage', stage: 3 }] } },
      { name: 'premium-ended', route: 'home', state: { ...base, entitlements: { ...base.entitlements, premium: { active: true, plan: 'monthly', until: 1000, autoRenewing: false } } } },
      {
        name: 'cancel-focus',
        route: 'focus',
        state: { ...base, activeTimer: { id: 'f1', kind: 'focus', minutes: 25, startedAt: now - 60_000, pausedAt: null, pausedTotalMs: 0, taskId: null } },
        act: (p) => p.getByRole('button', { name: t(locale, 'focus.cancelSession') }).first().click(),
      },
      { name: 'task-editor', route: 'tasks', state: base, act: (p) => p.getByRole('button', { name: t(locale, 'tasks.add') }).first().click() },
      {
        name: 'shop-buy',
        route: 'shop',
        state: base,
        act: async (p) => {
          await p.locator('main ul li button').nth(3).click();
        },
      },
      { name: 'reset', route: 'settings', state: base, act: (p) => p.getByRole('button', { name: t(locale, 'settings.reset') }).first().click() },
    ];
    for (const s of scenarios) {
      await seed(page, s.state);
      await open(page, s.route);
      if (s.act) {
        await s.act(page);
        await page.waitForTimeout(600);
      }
      await expect(page.locator('[role="dialog"]').first(), `${s.name} dialog`).toBeVisible({ timeout: 5000 });
      await check(page, `${size} ${locale} dialog ${s.name}`, dir && `${dir}/${s.name}.png`, issues);
    }
    expect(issues, issues.join('\n')).toEqual([]);
    await ctx.close();
  });
}

// On-screen keyboard: Android resizes the WebView; the focused field and the dialog's buttons
// must stay reachable. Simulated by shrinking the viewport after focusing the input.
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [412, 915]] as [number, number][]) {
  test(`keyboard ${w}x${h}`, async ({ browser }) => {
    const locale: Locale = 'pt-BR';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const issues: string[] = [];
    await seed(page, richState(locale, 'light'));
    await open(page, 'tasks');
    await page.getByRole('button', { name: t(locale, 'tasks.add') }).first().click();
    await page.waitForTimeout(500);
    const input = page.locator('[role="dialog"] input[type="text"], [role="dialog"] input:not([type])').first();
    await input.click();
    await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    await page.waitForTimeout(500);
    const box = await input.boundingBox();
    if (!box || box.y < 0 || box.y + box.height > Math.round(h * 0.55)) issues.push(`keyboard ${w}x${h}: focused input not visible (${JSON.stringify(box)})`);
    const save = page.locator('[role="dialog"] button[type="submit"], [role="dialog"] button').last();
    await save.scrollIntoViewIfNeeded();
    const sb = await save.boundingBox();
    if (!sb || sb.y + sb.height > Math.round(h * 0.55) + 1) issues.push(`keyboard ${w}x${h}: last dialog button unreachable`);
    mkdirSync(`${SHOTS()}/keyboard`, { recursive: true });
    await page.screenshot({ path: `${SHOTS()}/keyboard/${w}x${h}.png` });
    await check(page, `keyboard ${w}x${h}`, null, issues);
    expect(issues, issues.join('\n')).toEqual([]);
    await ctx.close();
  });
}
