import { useEffect, useState } from 'react';
import { IconCheck, IconCrown } from '../art/icons';
import { CrownArt } from '../art/illustrations';
import { CafeScene } from '../art/CafeScene';
import { PacksList, referencePrice, useStoreMessages, WebOnlyNote } from '../components/PaidContent';
import { Button, Card, PageHeader } from '../components/ui';
import { isPremium, PREMIUM_ITEMS, REFERENCE_PRICES_GBP } from '../domain/monetization';
import { useI18n } from '../i18n';
import { dayPhaseAt } from '../lib/dayPhase';
import { navigate } from '../lib/router';
import { sceneProps } from '../lib/scene';
import { clearStoreMessage, manageSubscription, planOffer, purchase, restore, useStore } from '../monetization/store';
import { useGame } from '../store/GameProvider';
import { ItemArt } from '../art/items';

export function Premium() {
  const { state, now } = useGame();
  const { t, locale } = useI18n();
  const store = useStore();
  const show = useStoreMessages();
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [preview, setPreview] = useState<string | null>(null);
  const premium = isPremium(state, now);
  const p = state.entitlements.premium;

  useEffect(() => {
    if (!store.message) return;
    show(store.message);
    clearStoreMessage();
  }, [store.message, show]);

  const offers = { monthly: planOffer(store.products, 'monthly'), yearly: planOffer(store.products, 'yearly') };
  const saving =
    offers.monthly && offers.yearly && offers.monthly.micros > 0
      ? Math.round((1 - offers.yearly.micros / (offers.monthly.micros * 12)) * 100)
      : Math.round((1 - REFERENCE_PRICES_GBP.yearly / (REFERENCE_PRICES_GBP.monthly * 12)) * 100);
  const chosen = offers[plan];
  const date = (ms: number) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(ms);

  return (
    <div className="pt-safe pb-32 lg:pb-10">
      <div className="mx-auto max-w-3xl px-4">
        <PageHeader title={t('premium.title')} icon={<IconCrown size={28} className="text-yellow-dark" />} onBack={() => (history.length > 1 ? history.back() : navigate('home'))} backLabel={t('common.back')} />

        <div className="mt-4 overflow-hidden rounded-[32px] border-4 border-surface bg-surface shadow-card">
          <CafeScene {...sceneProps(state)} preview={preview} className="block w-full" title={state.profile.cafeName} phase={dayPhaseAt(now)} />
        </div>

        <Card className="mt-4 p-5">
          <div className="flex items-center gap-3">
            <CrownArt size={56} />
            <div>
              <h2 className="font-display text-2xl font-bold">{premium ? t('premium.active') : t('premium.title')}</h2>
              <p className="text-muted">{premium && p.until ? `${t('premium.activeUntil', { date: date(p.until) })} · ${p.autoRenewing ? t('premium.renews') : t('premium.ends')}` : t('premium.subtitle')}</p>
            </div>
          </div>
          <ul className="mt-4 grid gap-2">
            {(['benefitNoAds', 'benefitItems', 'benefitBonus', 'benefitSupport'] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-light text-green-dark">
                  <IconCheck size={14} />
                </span>
                {t(`premium.${k}`)}
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {PREMIUM_ITEMS.map((id) => (
              <button key={id} type="button" onClick={() => setPreview(preview === id ? null : id)} aria-label={t(`items.${id}` as never)} className={`grid aspect-square place-items-center rounded-2xl bg-gradient-to-b from-[#FFF4D6] to-[#FFE6A8] ${preview === id ? 'ring-4 ring-yellow-dark' : ''}`}>
                <ItemArt id={id} size={52} />
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">{t('premium.keepFree')}</p>

          <WebOnlyNote />

          {!premium && (
            <>
              <div role="radiogroup" aria-label={t('premium.title')} className="mt-4 grid grid-cols-2 gap-3">
                {(['monthly', 'yearly'] as const).map((k) => {
                  const o = offers[k];
                  return (
                    <button key={k} type="button" role="radio" aria-checked={plan === k} onClick={() => setPlan(k)} className={`relative rounded-3xl border-2 p-4 text-left transition ${plan === k ? 'border-blue bg-blue/5' : 'border-tint/10'}`}>
                      {k === 'yearly' && saving > 0 && <span className="absolute -top-3 right-3 rounded-full bg-coral px-2 py-0.5 text-xs font-bold text-white">{t('premium.bestValue')} −{saving}%</span>}
                      <span className="block font-display text-lg font-semibold">{t(`premium.${k}`)}</span>
                      <span className="block text-sm text-muted">{t(k === 'monthly' ? 'premium.perMonth' : 'premium.perYear', { price: o ? o.price : referencePrice(k, locale) })}</span>
                      {o?.trial && <span className="mt-1 block text-xs font-semibold text-green-dark">{t('premium.trial')}</span>}
                    </button>
                  );
                })}
              </div>
              {!(offers.monthly && offers.yearly) && <p className="mt-2 text-xs text-muted">{t('premium.referenceNote')}</p>}
              {store.native && (
                <Button size="lg" className="mt-4 w-full" disabled={!chosen || store.busy === 'premium'} onClick={() => chosen && void purchase('premium', chosen.offerToken)}>
                  <IconCrown size={22} />
                  {chosen ? t('premium.subscribe') : store.status === 'loading' ? t('premium.loading') : t('premium.unavailable')}
                </Button>
              )}
              <p className="mt-3 text-xs text-muted">{t('premium.legal')}</p>
            </>
          )}

          {store.native && (
            <div className="mt-4 flex flex-wrap gap-2">
              {premium && (
                <Button variant="white" size="sm" onClick={manageSubscription}>
                  {t('premium.manage')}
                </Button>
              )}
              <Button variant="white" size="sm" disabled={store.busy === 'restore'} onClick={() => void restore(false)}>
                {t('premium.restore')}
              </Button>
            </div>
          )}
          <p className="mt-4 flex gap-4 text-sm">
            <a className="text-blue underline" href="legal/privacy.html">
              {t('premium.privacy')}
            </a>
            <a className="text-blue underline" href="legal/terms.html">
              {t('premium.terms')}
            </a>
          </p>
        </Card>

        <div className="mt-6">
          <PacksList onPreview={setPreview} />
        </div>
      </div>
    </div>
  );
}
