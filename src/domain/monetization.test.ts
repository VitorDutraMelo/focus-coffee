import { describe, expect, it } from 'vitest';
import { OBJECT_ART } from '../art/items';
import { translate } from '../i18n';
import { buildEntitlements, mergePurchase, type PlayPurchase } from '../monetization/entitlements';
import { inspectBackup, serializeBackup } from '../storage/backup';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from '../storage/migrations';
import { focusSession, MIN, onboarded, run, T0 } from '../test/helpers';
import { CATALOG, getItem, STARTER_OWNED } from './catalog';
import { reduce } from './game';
import {
  AD_DAILY_CAP,
  AD_REWARD_COINS,
  defaultEntitlements,
  hasAccess,
  INTERSTITIAL_EVERY,
  isPremium,
  NO_INTERSTITIAL_FIRST_MS,
  PACKS,
  PAID_ITEMS,
  PREMIUM_ITEMS,
  rewardedLeft,
  sanitizeEntitlements,
  sessionCoins,
  shouldShowInterstitial,
} from './monetization';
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
  it('adds 3 packs of 5 items and 5 Premium items, all with original art and both languages', () => {
    expect(PACKS).toHaveLength(3);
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
    let s = withEnt(onboarded(), { ...defaultEntitlements(), packs: ['pack_winter'] });
    expect(hasAccess(s, 'decor-fireplace', T0)).toBe(true);
    expect(hasAccess(s, 'table-sakura', T0)).toBe(false);
    s = run(s, { type: 'equipItem', itemId: 'decor-fireplace', now: T0 });
    expect(s.cafe.equipped.decor).toBe('decor-fireplace');
    s = withEnt(s, premium(T0 + 30 * DAY));
    expect(isPremium(s, T0)).toBe(true);
    expect(isPremium(s, T0 + 31 * DAY)).toBe(false);
    s = run(s, { type: 'equipItem', itemId: 'machine-gold', now: T0 });
    expect(s.cafe.equipped.machines).toBe('machine-gold');
  });

  it('when Premium ends or a pack is refunded, the café goes back to free items and nothing else is lost', () => {
    let s = withEnt(focusSession(onboarded(), 's1', 25, T0), { ...premium(), packs: ['pack_starlight'] });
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
    expect(sanitizeEntitlements({ premium: { active: 'yes' }, packs: ['pack_sakura', 'pack_fake', 'pack_sakura'] })).toEqual({ ...defaultEntitlements(), packs: ['pack_sakura'] });
    expect(sanitizeEntitlements(null)).toEqual(defaultEntitlements());
  });
});

describe('purchase verification on the device', () => {
  it('unlocks only what the server confirms', () => {
    const ok = mergePurchase(defaultEntitlements(), purchase('pack_sakura'), { valid: true, type: 'inapp', productId: 'pack_sakura', pack: 'pack_sakura', needsAck: false }, T0);
    expect(ok.packs).toEqual(['pack_sakura']);
    expect(ok.provisional).toEqual([]);
    const fake = mergePurchase(defaultEntitlements(), purchase('pack_sakura'), { valid: false, reason: 'unknown_token' }, T0);
    expect(fake.packs).toEqual([]);
  });

  it('grants provisionally while the server is unreachable, and never for pending payments', () => {
    const offline = mergePurchase(defaultEntitlements(), purchase('premium'), { error: 'network' }, T0);
    expect(offline.premium.active).toBe(true);
    expect(offline.provisional).toEqual(['premium']);
    const pending = mergePurchase(defaultEntitlements(), purchase('pack_winter', { purchaseState: 2 }), { error: 'network' }, T0);
    expect(pending.packs).toEqual([]);
  });

  it('a restore rebuilds everything from Google Play (expired or refunded items disappear)', () => {
    const verified = buildEntitlements(
      [purchase('premium'), purchase('pack_winter')],
      (p) =>
        p.productIds[0] === 'premium'
          ? { valid: true, type: 'subs', productId: 'premium', premium: { active: true, plan: 'yearly', until: T0 + 365 * DAY, autoRenewing: true }, needsAck: false }
          : { valid: true, type: 'inapp', productId: 'pack_winter', pack: 'pack_winter', needsAck: false },
      T0,
    );
    expect(verified).toMatchObject({ premium: { active: true, plan: 'yearly' }, packs: ['pack_winter'], provisional: [], checkedAt: T0 });
    expect(buildEntitlements([], () => ({ error: 'network' }), T0)).toEqual({ ...defaultEntitlements(), checkedAt: T0 });
  });
});

describe('ads', () => {
  const veteran = (): GameState => {
    const s = onboarded(T0 - 10 * DAY);
    return { ...s, profile: { ...s.profile, createdAt: T0 - 10 * DAY } };
  };

  it('rewarded videos pay once each, up to the daily cap, and reset the next day', () => {
    let s = veteran();
    for (let i = 0; i < AD_DAILY_CAP; i++) s = run(s, { type: 'adReward', rewardId: `ad${i}`, now: T0 + i * MIN });
    expect(s.wallet.balance).toBe(AD_DAILY_CAP * AD_REWARD_COINS);
    expect(reduce(s, { type: 'adReward', rewardId: 'ad-extra', now: T0 + 10 * MIN }).error).toBe('adLimit');
    expect(reduce(s, { type: 'adReward', rewardId: 'ad0', now: T0 + DAY }).error).toBe('alreadyClaimed');
    expect(rewardedLeft(s, T0 + DAY)).toBe(AD_DAILY_CAP);
    expect(s.transactions.filter((t) => t.reason === 'ad')).toHaveLength(AD_DAILY_CAP);
  });

  it('Premium users get no ads at all', () => {
    const s = withEnt(veteran(), premium());
    expect(rewardedLeft(s, T0)).toBe(0);
    expect(shouldShowInterstitial({ ...s, ads: { ...s.ads, focusSinceInterstitial: 9 } }, T0)).toBe(false);
  });

  it('interstitials are light: every 3 sessions, 15 min apart, never in the first two days', () => {
    let s = veteran();
    for (let i = 0; i < INTERSTITIAL_EVERY - 1; i++) s = focusSession(s, `s${i}`, 25, T0 + i * 30 * MIN);
    expect(shouldShowInterstitial(s, T0 + 2 * 60 * MIN)).toBe(false);
    s = focusSession(s, 's-last', 25, T0 + 3 * 60 * MIN);
    expect(shouldShowInterstitial(s, T0 + 4 * 60 * MIN)).toBe(true);
    s = run(s, { type: 'interstitialShown', now: T0 + 4 * 60 * MIN });
    expect(shouldShowInterstitial(s, T0 + 4 * 60 * MIN + MIN)).toBe(false);
    const fresh = { ...s, profile: { ...s.profile, createdAt: T0 }, ads: { ...s.ads, focusSinceInterstitial: 5, lastInterstitialAt: 0 } };
    expect(shouldShowInterstitial(fresh, T0 + NO_INTERSTITIAL_FIRST_MS - 1)).toBe(false);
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
    expect(out.ads.focusSinceInterstitial).toBe(0);
    expect(out.wallet).toEqual(v3.wallet);
    expect(out.sessions).toHaveLength(1);
  });

  it('a backup never carries purchases (Premium cannot be shared by file)', () => {
    const s = withEnt(onboarded(), { ...premium(), packs: ['pack_sakura'] });
    const text = serializeBackup(s, T0);
    expect(JSON.parse(text).state.entitlements).toEqual(defaultEntitlements());
    const tampered = JSON.parse(text);
    tampered.state.entitlements = { ...premium(), packs: ['pack_sakura', 'pack_winter', 'pack_starlight'] };
    tampered.state.cafe.equipped.machines = 'machine-gold';
    const back = inspectBackup(JSON.stringify(tampered)).state;
    expect(back.entitlements).toEqual(defaultEntitlements());
    expect(back.cafe.equipped.machines).toBe('machine-drip');
  });
});
