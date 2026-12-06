import { describe, expect, it } from 'vitest';
import { OBJECT_ART } from '../art/items';
import { translate } from '../i18n';
import { buildEntitlements, mergePurchase, type PlayPurchase } from '../monetization/entitlements';
import { inspectBackup, serializeBackup } from '../storage/backup';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from '../storage/migrations';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import { CATALOG, getItem, STARTER_OWNED } from './catalog';
import { reduce } from './game';
import { PACK_PRODUCTS } from '../server/verify';
import adsSource from '../monetization/ads.ts?raw';
import bridgeSource from '../monetization/bridge.ts?raw';
import {
  AD_DAILY_CAP,
  AD_REWARD_COINS,
  defaultEntitlements,
  hasAccess,
  isPremium,
  PACK_IDS,
  PACKS,
  PAID_ITEMS,
  PREMIUM_ITEMS,
  REFERENCE_PRICES_GBP,
  rewardedLeft,
  sanitizeEntitlements,
  sessionCoins,
} from './monetization';
import { PROVISIONAL_MS } from '../monetization/entitlements';
import type { Entitlements, GameState } from './types';

const DAY = 86_400_000;
const premium = (until: number | null = null): Entitlements => ({ ...defaultEntitlements(), premium: { active: true, plan: 'monthly', until, autoRenewing: true } });
const withEnt = (s: GameState, e: Entitlements) => run(s, { type: 'setEntitlements', entitlements: e, now: T0 });
const purchase = (productId: string, over: Partial<PlayPurchase> = {}): PlayPurchase => ({
  productIds: [productId],
  purchaseToken: `tok-${productId}`,
  purchaseState: 1,
  acknowledged: false,
  autoRenewing: true,
  purchaseTime: T0,
  ...over,
});

describe('paid content catalogue', () => {
  it('has exactly the 4 theme packs, priced as agreed, and the server accepts the same products', () => {
    expect(PACK_IDS).toEqual(['pack_japanese', 'pack_london', 'pack_christmas', 'pack_luxury']);
    expect(translate('en-GB', 'packs.names.pack_japanese')).toBe('Japanese Coffee');
    expect(translate('en-GB', 'packs.names.pack_london')).toBe('London Coffee');
    expect(translate('en-GB', 'packs.names.pack_christmas')).toBe('Christmas Coffee');
    expect(translate('en-GB', 'packs.names.pack_luxury')).toBe('Luxury Coffee');
    expect([...PACK_PRODUCTS]).toEqual(PACK_IDS);
    expect(REFERENCE_PRICES_GBP.monthly).toBe(2.99);
    expect(REFERENCE_PRICES_GBP.yearly).toBe(24.99);
  });

  it('adds 4 packs of 5 items and 5 Premium items, all with original art and both languages', () => {
    expect(PACKS).toHaveLength(4);
    for (const p of PACKS) expect(p.items).toHaveLength(5);
    expect(PREMIUM_ITEMS).toHaveLength(5);
    for (const item of PAID_ITEMS) {
      if (item.category !== 'walls' && item.category !== 'floors') expect(OBJECT_ART[item.id], item.id).toBeTypeOf('function');
      for (const loc of ['en-GB', 'pt-BR'] as const) expect(translate(loc, `items.${item.id}` as never)).not.toBe(`items.${item.id}`);
      expect(getItem(item.id)).toBeDefined();
    }
  });

  it('never moves free or coin content behind a payment', () => {
    const paid = new Set(PAID_ITEMS.map((i) => i.id));
    expect(CATALOG.some((i) => paid.has(i.id))).toBe(false);
    expect(STARTER_OWNED.some((id) => paid.has(id))).toBe(false);
  });

  it('paid items cannot be bought with coins nor equipped without the purchase', () => {
    const s = { ...onboarded(), wallet: { balance: 99_999, totalEarned: 99_999, totalSpent: 0 } };
    expect(reduce(s, { type: 'buyItem', itemId: 'table-sakura', txId: 'x', now: T0 }).error).toBe('paidItem');
    expect(reduce(s, { type: 'equipItem', itemId: 'machine-gold', now: T0 }).error).toBe('paidItem');
  });
});

describe('entitlements', () => {
  it('a pack unlocks its items; Premium unlocks Premium items while active', () => {
    let s = withEnt(onboarded(), { ...defaultEntitlements(), packs: ['pack_christmas'] });
    expect(hasAccess(s, 'decor-fireplace', T0)).toBe(true);
    expect(hasAccess(s, 'table-sakura', T0)).toBe(false);
    s = run(s, { type: 'equipItem', itemId: 'decor-fireplace', now: T0 });
    expect(s.cafe.equipped.decor).toBe('decor-fireplace');
    s = withEnt(s, premium(T0 + 30 * DAY));
    expect(isPremium(s, T0)).toBe(true);
    expect(isPremium(s, T0 + 31 * DAY)).toBe(false);
    s = run(s, { type: 'equipItem', itemId: 'wall-galaxy', now: T0 });
    expect(s.cafe.equipped.walls).toBe('wall-galaxy');
  });

  it('when Premium ends or a pack is refunded, the café goes back to free items and nothing else is lost', () => {
    let s = withEnt(focusSession(onboarded(), 's1', 25, T0), { ...premium(), packs: ['pack_luxury'] });
    s = run(s, { type: 'equipItem', itemId: 'machine-gold', now: T0 }, { type: 'equipItem', itemId: 'acc-telescope', now: T0 }, { type: 'equipItem', itemId: 'wall-galaxy', now: T0 });
    const coins = s.wallet.balance;
    s = withEnt(s, defaultEntitlements());
    expect(s.cafe.equipped.machines).toBe('machine-drip');
    expect(s.cafe.equipped.walls).toBe('wall-cream');
    expect(s.cafe.equipped.accessories).toBeUndefined();
    expect(s.wallet.balance).toBe(coins);
    expect(s.sessions).toHaveLength(1);
  });

  it('Premium adds 10% coins to focus sessions (rounded down)', () => {
    expect(sessionCoins(15, false)).toBe(15);
    expect(sessionCoins(15, true)).toBe(16);
    expect(sessionCoins(50, true)).toBe(55);
    const s = focusSession(withEnt(onboarded(), premium()), 's1', 60, T0);
    expect(s.wallet.balance).toBe(55);
  });

  it('repairs bad entitlement data', () => {
    expect(sanitizeEntitlements({ premium: { active: 'yes' }, packs: ['pack_london', 'pack_fake', 'pack_london'] })).toEqual({ ...defaultEntitlements(), packs: ['pack_london'] });
    expect(sanitizeEntitlements(null)).toEqual(defaultEntitlements());
  });
});

describe('purchase verification on the device', () => {
  it('unlocks only what the server confirms', () => {
    const ok = mergePurchase(defaultEntitlements(), purchase('pack_japanese'), { valid: true, type: 'inapp', productId: 'pack_japanese', pack: 'pack_japanese', needsAck: false }, T0);
    expect(ok.packs).toEqual(['pack_japanese']);
    expect(ok.provisional).toEqual([]);
    const fake = mergePurchase(defaultEntitlements(), purchase('pack_japanese'), { valid: false, reason: 'unknown_token' }, T0);
    expect(fake.packs).toEqual([]);
  });

  it('grants provisionally (for 3 days at a time) while the server is not set up, never for pending payments', () => {
    const offline = mergePurchase(defaultEntitlements(), purchase('premium'), { error: 'not_configured' }, T0);
    expect(offline.premium).toMatchObject({ active: true, until: T0 + PROVISIONAL_MS });
    expect(offline.provisional).toEqual(['premium']);
    expect(isPremium({ entitlements: offline }, T0 + PROVISIONAL_MS + 1)).toBe(false);
    const pending = mergePurchase(defaultEntitlements(), purchase('pack_christmas', { purchaseState: 2 }), { error: 'not_configured' }, T0);
    expect(pending.packs).toEqual([]);
  });

  it('blocking the network cannot unlock old or unknown purchases (fraud protection)', () => {
    const old = purchase('pack_luxury', { purchaseTime: T0 - 30 * DAY });
    expect(mergePurchase(defaultEntitlements(), old, { error: 'network' }, T0).packs).toEqual([]);
    // A purchase just made is honoured while the server is briefly unreachable…
    expect(mergePurchase(defaultEntitlements(), purchase('pack_luxury'), { error: 'network' }, T0 + 60_000).packs).toEqual(['pack_luxury']);
    // …and so is one this device already verified.
    const verified = { ...defaultEntitlements(), packs: ['pack_luxury' as const] };
    expect(buildEntitlements([old], () => ({ error: 'upstream' }), T0, verified).packs).toEqual(['pack_luxury']);
    const sub = { ...premium(T0 + 10 * DAY) };
    expect(buildEntitlements([purchase('premium', { purchaseTime: T0 - 60 * DAY })], () => ({ error: 'network' }), T0, sub).premium).toMatchObject({ active: true, until: T0 + 10 * DAY });
    expect(buildEntitlements([purchase('premium', { purchaseTime: T0 - 60 * DAY })], () => ({ error: 'network' }), T0).premium.active).toBe(false);
  });

  it('cancelled subscriptions stay until the paid period ends; expired or revoked ones unlock nothing', () => {
    const cancelled = mergePurchase(defaultEntitlements(), purchase('premium'), { valid: true, type: 'subs', productId: 'premium', premium: { active: true, plan: 'monthly', until: T0 + 5 * DAY, autoRenewing: false }, needsAck: false }, T0);
    expect(isPremium({ entitlements: cancelled }, T0 + 4 * DAY)).toBe(true);
    expect(isPremium({ entitlements: cancelled }, T0 + 6 * DAY)).toBe(false);
    const expired = mergePurchase(defaultEntitlements(), purchase('premium'), { valid: true, type: 'subs', productId: 'premium', premium: { active: false, plan: 'monthly', until: T0 - DAY, autoRenewing: false }, needsAck: false }, T0);
    expect(isPremium({ entitlements: expired }, T0)).toBe(false);
  });

  it('a restore rebuilds everything from Google Play (expired or refunded items disappear)', () => {
    const verified = buildEntitlements(
      [purchase('premium'), purchase('pack_london')],
      (p) =>
        p.productIds[0] === 'premium'
          ? { valid: true, type: 'subs', productId: 'premium', premium: { active: true, plan: 'yearly', until: T0 + 365 * DAY, autoRenewing: true }, needsAck: false }
          : { valid: true, type: 'inapp', productId: 'pack_london', pack: 'pack_london', needsAck: false },
      T0,
    );
    expect(verified).toMatchObject({ premium: { active: true, plan: 'yearly' }, packs: ['pack_london'], provisional: [], checkedAt: T0 });
    expect(buildEntitlements([], () => ({ error: 'network' }), T0)).toEqual({ ...defaultEntitlements(), checkedAt: T0 });
  });
});

describe('ads', () => {
  it('rewarded videos are the only ad: 5 per day, each paid once, reset the next day', () => {
    let s = onboarded();
    expect(AD_DAILY_CAP).toBe(5);
    for (let i = 0; i < AD_DAILY_CAP; i++) s = run(s, { type: 'adReward', rewardId: `ad${i}`, now: T0 + i * MIN });
    expect(s.wallet.balance).toBe(AD_DAILY_CAP * AD_REWARD_COINS);
    expect(reduce(s, { type: 'adReward', rewardId: 'ad-extra', now: T0 + 10 * MIN }).error).toBe('adLimit');
    expect(reduce(s, { type: 'adReward', rewardId: 'ad0', now: T0 + DAY }).error).toBe('alreadyClaimed');
    expect(rewardedLeft(s, T0 + DAY)).toBe(AD_DAILY_CAP);
    expect(s.transactions.filter((t) => t.reason === 'ad')).toHaveLength(AD_DAILY_CAP);
  });

  it('no ad is offered or paid during a focus session (running or paused); breaks are fine', () => {
    let s = run(onboarded(), { type: 'startTimer', id: 'f1', kind: 'focus', minutes: 25, taskId: null, now: T0 });
    expect(rewardedLeft(s, T0 + MIN)).toBe(0);
    expect(reduce(s, { type: 'adReward', rewardId: 'x', now: T0 + MIN }).error).toBe('adLimit');
    s = run(s, { type: 'pauseTimer', now: T0 + 2 * MIN });
    expect(rewardedLeft(s, T0 + 3 * MIN)).toBe(0);
    s = run(s, { type: 'cancelTimer', now: T0 + 4 * MIN });
    expect(rewardedLeft(s, T0 + 5 * MIN)).toBe(AD_DAILY_CAP);
  });

  it('Premium users get no ads at all', () => {
    const s = withEnt(onboarded(), premium());
    expect(rewardedLeft(s, T0)).toBe(0);
    expect(reduce(s, { type: 'adReward', rewardId: 'x', now: T0 }).error).toBe('adLimit');
  });

  it('the app contains no interstitial, banner or app-open ads', () => {
    for (const src of [adsSource, bridgeSource]) expect(src).not.toMatch(/prepareInterstitial|showInterstitial|showBanner|AppOpen/);
  });
});

describe('schema v4 and backups', () => {
  it('v3 → v4 adds empty entitlements and ad pacing without touching progress', () => {
    const v3 = JSON.parse(JSON.stringify(focusSession(onboarded(), 's1', 25, T0)));
    delete v3.entitlements;
    delete v3.ads;
    const out = normalizeState(migrate(v3, 3));
    expect(CURRENT_SCHEMA_VERSION).toBe(4);
    expect(out.entitlements).toEqual(defaultEntitlements());
    expect(out.ads).toEqual({ rewardedDay: '', rewardedCount: 0 });
    expect(out.wallet).toEqual(v3.wallet);
    expect(out.sessions).toHaveLength(1);
  });

  it('a backup never carries purchases (Premium cannot be shared by file)', () => {
    const s = withEnt(onboarded(), { ...premium(), packs: ['pack_luxury'] });
    const text = serializeBackup(s, T0);
    expect(JSON.parse(text).state.entitlements).toEqual(defaultEntitlements());
    const tampered = JSON.parse(text);
    tampered.state.entitlements = { ...premium(), packs: [...PACK_IDS] };
    tampered.state.cafe.equipped.machines = 'machine-gold';
    const back = inspectBackup(JSON.stringify(tampered)).state;
    expect(back.entitlements).toEqual(defaultEntitlements());
    expect(back.cafe.equipped.machines).toBe('machine-drip');
  });
});

describe('V1.2.1 — purchase policy', () => {
  const validPack = { valid: true, type: 'inapp', productId: 'pack_london', pack: 'pack_london', needsAck: false } as const;
  it('commercial builds never unlock anything new without a valid server answer', () => {
    for (const error of ['not_configured', 'network', 'upstream'] as const) {
      const e = mergePurchase(defaultEntitlements(), purchase('premium'), { error }, T0 + 1000, defaultEntitlements(), 'commercial');
      expect(e.premium.active).toBe(false);
      expect(e.provisional).toEqual([]);
      expect(mergePurchase(defaultEntitlements(), purchase('pack_london'), { error }, T0, defaultEntitlements(), 'commercial').packs).toEqual([]);
    }
    expect(mergePurchase(defaultEntitlements(), purchase('pack_london'), validPack, T0, defaultEntitlements(), 'commercial').packs).toEqual(['pack_london']);
  });

  it('commercial builds keep what this device already verified, Premium only until the verified end', () => {
    const verified = { ...premium(T0 + 5 * DAY), packs: ['pack_london' as const] };
    const offline = buildEntitlements([purchase('premium'), purchase('pack_london')], () => ({ error: 'network' }), T0, verified, 'commercial');
    expect(offline).toMatchObject({ premium: { active: true, until: T0 + 5 * DAY }, packs: ['pack_london'] });
    expect(buildEntitlements([purchase('premium')], () => ({ error: 'network' }), T0 + 6 * DAY, verified, 'commercial').premium.active).toBe(false);
    // A provisional unlock from a test build is not "verified".
    const provisional = { ...premium(T0 + DAY), packs: ['pack_london' as const], provisional: ['premium', 'pack_london'] };
    expect(buildEntitlements([purchase('premium'), purchase('pack_london')], () => ({ error: 'network' }), T0, provisional, 'commercial')).toMatchObject({ premium: { active: false }, packs: [] });
  });

  it('the 3-day provisional window (test builds) cannot be renewed by restarting, blocking the network or reinstalling', () => {
    const p = purchase('premium');
    let e = defaultEntitlements();
    // Restart every day: each rebuild uses the previous state.
    for (let day = 0; day < 6; day++) e = buildEntitlements([p], () => ({ error: 'not_configured' }), T0 + day * DAY, e);
    expect(e.premium.active).toBe(false);
    expect(isPremium({ entitlements: buildEntitlements([p], () => ({ error: 'not_configured' }), T0 + DAY, e) }, T0 + DAY)).toBe(true);
    // Reinstall (no previous state) after the window: nothing.
    expect(buildEntitlements([p], () => ({ error: 'network' }), T0 + 4 * DAY).premium.active).toBe(false);
    expect(buildEntitlements([purchase('pack_japanese')], () => ({ error: 'not_configured' }), T0 + 4 * DAY).packs).toEqual([]);
    // The window ends 3 days after Google's purchase time, not after the last start-up.
    expect(mergePurchase(defaultEntitlements(), p, { error: 'not_configured' }, T0 + 2 * DAY).premium.until).toBe(T0 + PROVISIONAL_MS);
    // A purchase time in the future (bad clock) is not trusted.
    expect(mergePurchase(defaultEntitlements(), purchase('pack_luxury', { purchaseTime: T0 + 10 * DAY }), { error: 'network' }, T0).packs).toEqual([]);
  });

  it('backups never carry purchases', () => {
    const s = withEnt(onboarded(), { ...premium(T0 + 30 * DAY), packs: ['pack_luxury'] });
    const restored = inspectBackup(serializeBackup(s)).state;
    expect(restored.entitlements).toEqual(defaultEntitlements());
  });
});
