// Theme packs and Premium items (Shop "Premium" tab and the Premium screen).
import { IconCheck, IconCrown, IconLock } from '../art/icons';
import { CrownArt } from '../art/illustrations';
import { ItemArt } from '../art/items';
import { hasAccess, isPremium, ownsPack, PACKS, PREMIUM_ITEMS, REFERENCE_PRICES_GBP } from '../domain/monetization';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { purchase, useStore } from '../monetization/store';
import { useGame } from '../store/GameProvider';
import { Button, useToast } from './ui';

/** Formats a reference price (GBP) for display when Google Play has no localised price. */
export const referencePrice = (key: keyof typeof REFERENCE_PRICES_GBP, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'GBP' }).format(REFERENCE_PRICES_GBP[key]);

export function useStoreMessages() {
  const { t } = useI18n();
  const toast = useToast();
  return (m: string | null) => {
    if (!m) return;
    const map: Record<string, string> = {
      thanks: t('premium.thanks'),
      pending: t('premium.pending'),
      error: t('premium.error'),
      cancelled: t('premium.cancelled'),
      restored: t('premium.restored'),
      nothing: t('premium.nothingToRestore'),
      unavailable: t('premium.unavailable'),
      verifying: t('premium.verifying'),
      unverified: t('premium.unverified'),
    };
    toast(map[m] ?? m, { tone: m === 'error' || m === 'unavailable' ? 'error' : 'default' });
  };
}

function Thumb({ id, onPreview, equipped, locked, onClick }: { id: string; onPreview?: (id: string | null) => void; equipped: boolean; locked: boolean; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => onPreview?.(id)}
      onMouseLeave={() => onPreview?.(null)}
      aria-label={`${t(`items.${id}` as never)}${equipped ? ` — ${t('shop.equipped')}` : ''}`}
      className={`pressable relative grid aspect-square place-items-center rounded-2xl bg-gradient-to-b from-cream to-cream-dark ${equipped ? 'ring-4 ring-blue' : ''}`}
    >
      <ItemArt id={id} size={56} />
      {locked && (
        <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-surface text-ink shadow-soft">
          <IconLock size={13} />
        </span>
      )}
      {equipped && (
        <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-blue text-white">
          <IconCheck size={13} />
        </span>
      )}
    </button>
  );
}

/** Paid items: tap to preview; owned ones are equipped straight away. */
function useEquip(onPreview?: (id: string | null) => void) {
  const { state, act, now } = useGame();
  const { t } = useI18n();
  const toast = useToast();
  return (id: string) => {
    onPreview?.(id);
    if (!hasAccess(state, id, now)) return;
    act({ type: 'equipItem', itemId: id });
    toast(t('shop.equippedToast', { item: t(`items.${id}` as never) }), { icon: <IconCheck size={18} className="text-green-dark" /> });
  };
}

export function PacksList({ onPreview }: { onPreview?: (id: string | null) => void }) {
  const { state } = useGame();
  const { t, locale } = useI18n();
  const store = useStore();
  const equip = useEquip(onPreview);
  return (
    <section>
      <h2 className="font-display text-xl font-semibold">{t('packs.title')}</h2>
      <p className="mb-3 text-sm text-muted">{t('packs.subtitle')}</p>
      <div className="grid grid-cols-1 gap-3">
        {PACKS.map((p) => {
          const owned = ownsPack(state, p.id);
          const price = store.products[p.id]?.price;
          return (
            <div key={p.id} className="rounded-3xl bg-surface p-4 shadow-soft" style={{ borderTop: `6px solid ${p.color}` }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold">{t(`packs.names.${p.id}`)}</h3>
                  <p className="text-sm text-muted">{t(`packs.descs.${p.id}`)}</p>
                </div>
                <span className="shrink-0 rounded-full bg-tint/5 px-2.5 py-1 text-xs font-semibold text-muted">{t('packs.items', { n: p.items.length })}</span>
              </div>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {p.items.map((id) => (
                  <Thumb key={id} id={id} onPreview={onPreview} locked={!owned} equipped={Object.values(state.cafe.equipped).includes(id)} onClick={() => equip(id)} />
                ))}
              </div>
              <div className="mt-3">
                {owned ? (
                  <span className="inline-flex h-10 items-center gap-1 rounded-full bg-green-light px-4 font-display font-semibold text-green-dark">
                    <IconCheck size={18} />
                    {t('packs.owned')}
                  </span>
                ) : store.native ? (
                  <Button size="md" className="w-full" disabled={!price || store.busy === p.id} onClick={() => void purchase(p.id)}>
                    {price ? t('packs.buy', { price }) : store.status === 'loading' ? t('premium.loading') : t('premium.unavailable')}
                  </Button>
                ) : null}
                {!owned && !price && <p className="mt-2 text-xs text-muted">{t('packs.reference', { price: referencePrice(p.id, locale) })}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function PremiumItems({ onPreview }: { onPreview?: (id: string | null) => void }) {
  const { state, now } = useGame();
  const { t } = useI18n();
  const equip = useEquip(onPreview);
  const premium = isPremium(state, now);
  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#FFF4D6] to-[#FFE6A8] p-4 text-ink shadow-soft">
      <div className="flex items-center gap-3">
        <CrownArt size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold">{t('premium.title')}</h2>
          <p className="text-sm text-ink/70">{premium ? t('premium.active') : t('premium.benefitItems')}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {PREMIUM_ITEMS.map((id) => (
          <Thumb key={id} id={id} onPreview={onPreview} locked={!premium} equipped={Object.values(state.cafe.equipped).includes(id)} onClick={() => (premium ? equip(id) : (onPreview?.(id), undefined))} />
        ))}
      </div>
      {!premium && (
        <Button size="md" variant="yellow" className="mt-3 w-full" onClick={() => navigate('premium')}>
          <IconCrown size={20} />
          {t('paywall.getPremium')}
        </Button>
      )}
    </section>
  );
}

export function WebOnlyNote() {
  const { t } = useI18n();
  const store = useStore();
  if (store.native) return null;
  return <p className="rounded-2xl bg-butter p-3 text-sm text-ink">{t('premium.webOnly')}</p>;
}
