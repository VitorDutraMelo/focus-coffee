import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Coin } from '../art/Brand';
import { CafeScene } from '../art/CafeScene';
import { IconBox, IconCheck, IconChevron, IconCrown, IconLock, IconSearch, Star } from '../art/icons';
import { PacksList, PremiumItems, WebOnlyNote } from '../components/PaidContent';
import { RewardedAdButton } from '../components/RewardedAd';
import { accessibleItems, hasAccess, PAID_ITEMS } from '../domain/monetization';
import { ShopBag } from '../art/illustrations';
import { ItemArt } from '../art/items';
import { Card, Chip, CoinPill, ConfirmModal, ProgressBar, useToast } from '../components/ui';
import { ACHIEVEMENTS } from '../domain/achievements';
import { CATALOG, SHOP_CATEGORIES, isOptionalCategory, lockReason, type ItemTheme, type ShopItem } from '../domain/catalog';
import { levelFromXp } from '../domain/economy';
import { cafeStage, STAGES } from '../domain/evolution';
import type { ShopCategory } from '../domain/types';
import { useI18n } from '../i18n';
import { dayPhaseAt } from '../lib/dayPhase';
import { newId } from '../lib/id';
import { navigate } from '../lib/router';
import { sceneProps } from '../lib/scene';
import { useGame } from '../store/GameProvider';

type Tab = 'featured' | ShopCategory;
type Mode = 'shop' | 'inventory' | 'premium';
const THEMES: ItemTheme[] = ['botanical', 'retro', 'night', 'classic'];

/** Case- and accent-insensitive text match. */
export function matches(text: string, query: string): boolean {
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return norm(text).includes(norm(query.trim()));
}

export function Shop() {
  const { state, act, now } = useGame();
  const { t, formatNumber } = useI18n();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('shop');
  const [tab, setTab] = useState<Tab>('featured');
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<ItemTheme | null>(null);
  const [affordable, setAffordable] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [buying, setBuying] = useState<ShopItem | null>(null);

  const ctx = { level: levelFromXp(state.xp).level, stage: cafeStage(state), achievements: state.achievements };
  const name = (id: string) => t(`items.${id}` as never);
  const owned = (id: string) => hasAccess(state, id, now);
  const isEquipped = (item: ShopItem) => state.cafe.equipped[item.category] === item.id;

  const items = useMemo(() => {
    let list: ShopItem[] = mode === 'inventory' ? [...CATALOG, ...PAID_ITEMS] : CATALOG;
    if (mode === 'inventory') list = list.filter((i) => owned(i.id));
    if (query.trim()) list = list.filter((i) => matches(name(i.id), query) || matches(t(`shop.categories.${i.category}`), query));
    else if (tab !== 'featured') list = list.filter((i) => i.category === tab);
    else if (mode === 'shop') list = list.filter((i) => i.featured || (i.price > 0 && !owned(i.id) && !lockReason(i, ctx))).slice(0, 12);
    if (theme) list = list.filter((i) => i.theme === theme);
    if (affordable && mode === 'shop') list = list.filter((i) => !owned(i.id) && i.price <= state.wallet.balance && !lockReason(i, ctx));
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tab, query, theme, affordable, state.cafe.owned, state.entitlements, state.wallet.balance, ctx.level, ctx.stage, state.achievements, t]);

  const ownedCount = state.cafe.owned.length;
  const inventoryCount = accessibleItems(state, now).length;
  const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;

  const lockText = (item: ShopItem) => {
    const r = lockReason(item, ctx);
    if (!r) return null;
    if (r.level) return t('shop.lockedLevel', { n: r.level });
    if (r.stage) return t('shop.lockedStage', { stage: t(`stages.names.${STAGES[r.stage - 1].key}`) });
    return t('shop.lockedAchievement', { name: t(`achievements.${r.achievement!}.name`) });
  };

  const onItem = (item: ShopItem) => {
    setPreview(item.id);
    if (isEquipped(item)) return;
    if (owned(item.id)) {
      act({ type: 'equipItem', itemId: item.id });
      toast(t('shop.equippedToast', { item: name(item.id) }), { icon: <IconCheck size={18} className="text-green-dark" /> });
      setPreview(null);
      return;
    }
    const locked = lockText(item);
    if (locked) {
      toast(locked, { icon: <IconLock size={18} /> });
      return;
    }
    if (state.wallet.balance < item.price) {
      toast(t('shop.needMore', { n: item.price - state.wallet.balance }), { tone: 'error' });
      return;
    }
    setBuying(item);
  };

  const unequip = (item: ShopItem) => {
    if (!isOptionalCategory(item.category)) return;
    act({ type: 'unequipItem', category: item.category });
    toast(t('shop.unequippedToast', { item: name(item.id) }));
    setPreview(null);
  };

  const heading = query.trim() ? t('shop.search') : tab === 'featured' ? (mode === 'inventory' ? t('shop.inventoryTab') : t('shop.featured')) : t(`shop.categories.${tab}`);

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-5xl px-4">
        <header className="flex items-center justify-between gap-3 pt-5">
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
            <ShopBag size={36} />
            {t('shop.title')}
          </h1>
          <CoinPill amount={state.wallet.balance} />
        </header>

        <div role="tablist" aria-label={t('shop.title')} className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-tint/5 p-1">
          {(['shop', 'inventory', 'premium'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`flex h-10 items-center justify-center gap-2 rounded-full font-display text-sm font-semibold transition ${mode === m ? 'bg-surface shadow-soft' : 'text-muted'}`}
            >
              {m === 'shop' ? <ShopBag size={20} /> : m === 'inventory' ? <IconBox size={18} /> : <IconCrown size={18} className="text-yellow-dark" />}
              <span className="truncate">{m === 'shop' ? t('shop.shopTab') : m === 'inventory' ? `${t('shop.inventoryTab')} · ${inventoryCount}` : t('paywall.paidTab')}</span>
            </button>
          ))}
        </div>

        {mode !== 'premium' && (
          <>
        <label className="mt-3 flex h-12 items-center gap-2 rounded-full bg-surface px-4 shadow-soft">
          <IconSearch size={20} className="text-muted" />
          <span className="sr-only">{t('shop.search')}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('shop.search')} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
        </label>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
          <Chip active={tab === 'featured'} onClick={() => setTab('featured')}>
            <Star size={18} />
            {mode === 'inventory' ? t('shop.allThemes') : t('shop.featured')}
          </Chip>
          {SHOP_CATEGORIES.map((c) => (
            <Chip key={c} active={tab === c} onClick={() => setTab(c)}>
              <ItemArt id={CATALOG.find((i) => i.category === c && i.price > 0)!.id} size={22} />
              {t(`shop.categories.${c}`)}
            </Chip>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-wrap lg:px-0">
          {THEMES.map((th) => (
            <Chip key={th} active={theme === th} onClick={() => setTheme(theme === th ? null : th)}>
              {t(`shop.themes.${th}`)}
            </Chip>
          ))}
          {mode === 'shop' && (
            <Chip active={affordable} onClick={() => setAffordable(!affordable)}>
              <Coin size={18} />
              {t('shop.onlyAffordable')}
            </Chip>
          )}
        </div>
          </>
        )}

        <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-5 lg:self-start">
            <div className="relative overflow-hidden rounded-[32px] border-4 border-surface bg-surface shadow-card">
              <CafeScene {...sceneProps(state)} preview={preview} className="block w-full" title={state.profile.cafeName} phase={dayPhaseAt(now)} />
              {preview && !owned(preview) && (
                <span className="absolute left-3 top-3 rounded-full bg-purple px-3 py-1 font-display text-sm font-semibold text-white shadow-soft">{t('shop.preview')}</span>
              )}
            </div>
            <div className="mt-4 hidden grid-cols-1 gap-3 lg:grid">
              <ProgressCards owned={ownedCount} unlocked={unlockedCount} />
            </div>
          </div>

          {mode === 'premium' ? (
            <div className="grid grid-cols-1 content-start gap-4">
              <WebOnlyNote />
              <PremiumItems onPreview={setPreview} />
              <PacksList onPreview={setPreview} />
            </div>
          ) : (
          <div>
            <RewardedAdButton className="mb-4" />
            <h2 className="mb-3 flex items-center justify-between font-display text-xl font-semibold">
              {heading}
              {tab === 'featured' && mode === 'shop' && !query && (
                <button type="button" className="-my-3 py-3 pl-3 text-sm font-medium text-blue" onClick={() => setTab('tables')}>
                  {t('shop.seeAll')} →
                </button>
              )}
            </h2>
            {tab !== 'featured' && isOptionalCategory(tab) && <p className="-mt-2 mb-3 text-sm text-muted">{t('shop.optional')}</p>}
            {items.length === 0 && <p className="rounded-3xl bg-surface p-6 text-center text-muted shadow-soft">{mode === 'inventory' && !query ? t('shop.inventoryEmpty') : t('shop.noResults')}</p>}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => {
                const has = owned(item.id);
                const equipped = isEquipped(item);
                const locked = has ? null : lockText(item);
                const canAfford = state.wallet.balance >= item.price;
                return (
                  <motion.li key={item.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => onItem(item)}
                      onMouseEnter={() => setPreview(item.id)}
                      onMouseLeave={() => setPreview(null)}
                      aria-label={`${name(item.id)}${equipped ? ` — ${t('shop.equipped')}` : locked ? ` — ${locked}` : ''}`}
                      className={`pressable flex h-full w-full flex-col items-center rounded-3xl bg-surface p-3 text-center shadow-soft transition ${equipped ? 'ring-4 ring-blue' : ''}`}
                    >
                      <div className="relative grid h-24 w-full place-items-center rounded-2xl bg-gradient-to-b from-cream to-cream-dark">
                        <ItemArt id={item.id} size={80} />
                        {locked && (
                          <span className="absolute inset-0 grid place-items-center rounded-2xl bg-night/30">
                            <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-ink shadow-soft">
                              <IconLock size={18} />
                            </span>
                          </span>
                        )}
                      </div>
                      <span className="mt-2 line-clamp-2 min-h-[2.5rem] font-display text-sm font-semibold leading-tight">{name(item.id)}</span>
                      <span className="mt-1.5">
                        {equipped ? (
                          <span className="inline-flex h-8 items-center gap-1 rounded-full bg-blue px-3 font-display text-sm font-semibold text-white">
                            <IconCheck size={16} />
                            {t('shop.equipped')}
                          </span>
                        ) : has ? (
                          <span className="inline-flex h-8 items-center rounded-full bg-green-light px-3 font-display text-sm font-semibold text-green-dark">{t('shop.equip')}</span>
                        ) : locked ? (
                          <span className="inline-flex min-h-8 items-center rounded-full bg-tint/5 px-3 py-1 text-xs font-semibold leading-tight text-muted">{locked}</span>
                        ) : (
                          <span className={`inline-flex h-8 items-center gap-1 rounded-full px-3 font-display text-sm font-bold ${canAfford ? 'bg-yellow/30' : 'bg-tint/5 text-muted'}`}>
                            <Coin size={18} />
                            {formatNumber(item.price)}
                          </span>
                        )}
                      </span>
                    </button>
                    {equipped && isOptionalCategory(item.category) && (
                      <button type="button" onClick={() => unequip(item)} className="mt-1.5 h-9 rounded-full text-sm font-semibold text-coral">
                        {t('shop.unequip')}
                      </button>
                    )}
                  </motion.li>
                );
              })}
            </ul>
            <div className="mt-5 grid grid-cols-1 gap-3 lg:hidden">
              <ProgressCards owned={ownedCount} unlocked={unlockedCount} />
            </div>
          </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={!!buying}
        title={buying ? name(buying.id) : ''}
        message={buying ? t('shop.confirmBuy', { item: name(buying.id), price: formatNumber(buying.price) }) : ''}
        confirmLabel={t('shop.buy')}
        cancelLabel={t('common.cancel')}
        onCancel={() => {
          setBuying(null);
          setPreview(null);
        }}
        onConfirm={() => {
          if (!buying) return;
          const err = act({ type: 'buyItem', itemId: buying.id, txId: newId('tx') });
          if (err === 'insufficientFunds') toast(t('shop.insufficient'), { tone: 'error' });
          else if (err === 'locked') toast(lockText(buying) ?? t('shop.locked'), { tone: 'error' });
          else if (!err) toast(t('shop.bought', { item: name(buying.id) }), { icon: <Coin size={20} /> });
          setBuying(null);
          setPreview(null);
        }}
      />
    </div>
  );
}

function ProgressCards({ owned, unlocked }: { owned: number; unlocked: number }) {
  const { t } = useI18n();
  return (
    <>
      <Card className="p-0">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex w-full items-center gap-3 p-4 text-left">
          <ShopBag size={34} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display font-semibold">{t('shop.progress')}</span>
              <span className="text-xs text-muted">{t('shop.items', { n: owned, total: CATALOG.length })}</span>
            </div>
            <ProgressBar value={owned / CATALOG.length} className="mt-1.5" />
          </div>
        </button>
      </Card>
      <Card className="p-0">
        <button type="button" onClick={() => navigate('profile', { section: 'achievements' })} className="flex w-full items-center gap-3 p-4 text-left">
          <Star size={34} />
          <span className="flex-1 font-display font-semibold">{t('shop.achievements')}</span>
          <span className="text-sm text-muted">
            {unlocked} / {ACHIEVEMENTS.length}
          </span>
          <IconChevron size={20} className="text-muted" />
        </button>
      </Card>
    </>
  );
}
