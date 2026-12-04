import { motion } from 'framer-motion';
import { useState } from 'react';
import { Coin } from '../art/Brand';
import { CafeScene } from '../art/CafeScene';
import { IconCheck, IconChevron, Star } from '../art/icons';
import { ShopBag } from '../art/illustrations';
import { ItemArt } from '../art/items';
import { Card, Chip, CoinPill, ConfirmModal, ProgressBar, useToast } from '../components/ui';
import { ACHIEVEMENTS } from '../domain/achievements';
import { CATALOG, SHOP_CATEGORIES, type ShopItem } from '../domain/catalog';
import type { ShopCategory } from '../domain/types';
import { useI18n } from '../i18n';
import { newId } from '../lib/id';
import { navigate } from '../lib/router';
import { dayPhaseAt } from '../lib/dayPhase';
import { useGame } from '../store/GameProvider';

type Tab = 'featured' | ShopCategory;

export function Shop() {
  const { state, act, now } = useGame();
  const { t, formatNumber } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('featured');
  const [preview, setPreview] = useState<string | null>(null);
  const [buying, setBuying] = useState<ShopItem | null>(null);

  const items = tab === 'featured' ? CATALOG.filter((i) => i.featured || (i.price > 0 && !state.cafe.owned.includes(i.id))).slice(0, 9) : CATALOG.filter((i) => i.category === tab);
  const ownedCount = state.cafe.owned.length;
  const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;

  const onItem = (item: ShopItem) => {
    const owned = state.cafe.owned.includes(item.id);
    const equipped = state.cafe.equipped[item.category] === item.id;
    setPreview(item.id);
    if (equipped) return;
    if (owned) {
      act({ type: 'equipItem', itemId: item.id });
      toast(t('shop.equippedToast', { item: t(`items.${item.id}` as never) }), { icon: <IconCheck size={18} className="text-green-dark" /> });
      setPreview(null);
      return;
    }
    if (state.wallet.balance < item.price) {
      toast(t('shop.needMore', { n: item.price - state.wallet.balance }), { tone: 'error' });
      return;
    }
    setBuying(item);
  };

  return (
    <div className="pt-safe pb-32 lg:pb-10">
      <div className="mx-auto max-w-5xl px-4">
        <header className="flex items-center justify-between gap-3 pt-5">
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
            <ShopBag size={36} />
            {t('shop.title')}
          </h1>
          <CoinPill amount={state.wallet.balance} />
        </header>

        <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
          <Chip active={tab === 'featured'} onClick={() => setTab('featured')}>
            <Star size={18} />
            {t('shop.featured')}
          </Chip>
          {SHOP_CATEGORIES.map((c) => (
            <Chip key={c} active={tab === c} onClick={() => setTab(c)}>
              <ItemArt id={CATALOG.find((i) => i.category === c && i.price > 0)!.id} size={22} />
              {t(`shop.categories.${c}`)}
            </Chip>
          ))}
        </div>

        <div className="mt-3 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
          <div className="lg:sticky lg:top-5 lg:self-start">
            <div className="relative overflow-hidden rounded-[32px] border-4 border-surface bg-surface shadow-card">
              <CafeScene equipped={state.cafe.equipped} characterId={state.profile.characterId} preview={preview} className="block w-full" title={state.profile.cafeName} phase={dayPhaseAt(now)} />
              {preview && !state.cafe.owned.includes(preview) && (
                <span className="absolute left-3 top-3 rounded-full bg-purple px-3 py-1 font-display text-sm font-semibold text-white shadow-soft">{t('shop.preview')}</span>
              )}
            </div>
            <div className="mt-4 hidden gap-3 lg:grid">
              <ProgressCards owned={ownedCount} unlocked={unlockedCount} />
            </div>
          </div>

          <div>
            <h2 className="mb-3 flex items-center justify-between font-display text-xl font-semibold">
              {tab === 'featured' ? t('shop.featured') : t(`shop.categories.${tab}`)}
              {tab === 'featured' && (
                <button type="button" className="text-sm font-medium text-blue" onClick={() => setTab('tables')}>
                  {t('shop.seeAll')} →
                </button>
              )}
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => {
                const owned = state.cafe.owned.includes(item.id);
                const equipped = state.cafe.equipped[item.category] === item.id;
                const affordable = state.wallet.balance >= item.price;
                return (
                  <motion.li key={item.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                    <button
                      type="button"
                      onClick={() => onItem(item)}
                      onMouseEnter={() => setPreview(item.id)}
                      onMouseLeave={() => setPreview(null)}
                      className={`flex h-full w-full flex-col items-center rounded-3xl bg-surface p-3 text-center shadow-soft transition active:scale-95 ${equipped ? 'ring-4 ring-blue' : ''}`}
                    >
                      <div className="grid h-24 w-full place-items-center rounded-2xl bg-gradient-to-b from-cream to-cream-dark">
                        <ItemArt id={item.id} size={80} />
                      </div>
                      <span className="mt-2 line-clamp-2 min-h-[2.5rem] font-display text-sm font-semibold leading-tight">{t(`items.${item.id}` as never)}</span>
                      <span className="mt-1.5">
                        {equipped ? (
                          <span className="inline-flex h-8 items-center gap-1 rounded-full bg-blue px-3 font-display text-sm font-semibold text-white">
                            <IconCheck size={16} />
                            {t('shop.equipped')}
                          </span>
                        ) : owned ? (
                          <span className="inline-flex h-8 items-center rounded-full bg-green-light px-3 font-display text-sm font-semibold text-green-dark">{t('shop.equip')}</span>
                        ) : (
                          <span className={`inline-flex h-8 items-center gap-1 rounded-full px-3 font-display text-sm font-bold ${affordable ? 'bg-yellow/30' : 'bg-tint/5 text-muted'}`}>
                            <Coin size={18} />
                            {formatNumber(item.price)}
                          </span>
                        )}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
            <div className="mt-5 grid gap-3 lg:hidden">
              <ProgressCards owned={ownedCount} unlocked={unlockedCount} />
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={!!buying}
        title={buying ? t(`items.${buying.id}` as never) : ''}
        message={buying ? t('shop.confirmBuy', { item: t(`items.${buying.id}` as never), price: formatNumber(buying.price) }) : ''}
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
          else if (!err) toast(t('shop.bought', { item: t(`items.${buying.id}` as never) }), { icon: <Coin size={20} /> });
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
