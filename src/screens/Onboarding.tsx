import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { AppIcon, Wordmark } from '../art/Brand';
import { Barista } from '../art/Barista';
import { CafeScene } from '../art/CafeScene';
import { SleepingCat } from '../art/Cat';
import { IconBack } from '../art/icons';
import { Button } from '../components/ui';
import { STARTER_EQUIPPED } from '../domain/catalog';
import type { CharacterId, Locale } from '../domain/types';
import { I18nProvider, LOCALES, useI18n } from '../i18n';
import { useGame } from '../store/GameProvider';
import { navigate } from '../lib/router';

const CHARACTERS: CharacterId[] = ['mia', 'leo', 'sol', 'kai'];
const STEPS = 5;

export function Onboarding() {
  const { state, act } = useGame();
  const [step, setStep] = useState(0);
  const [locale, setLocale] = useState<Locale>(state.settings.locale);
  const [name, setName] = useState(state.profile.name);
  const [characterId, setCharacterId] = useState<CharacterId>(state.profile.characterId);
  const [cafeName, setCafeName] = useState(state.profile.cafeName);

  const finish = () => {
    act({ type: 'onboard', name, cafeName, characterId, locale });
    navigate('home');
  };

  return (
    // Preview the chosen language immediately, before it is saved.
    <I18nProvider locale={locale}>
      <OnboardingInner
        {...{ step, setStep, locale, setLocale, name, setName, characterId, setCharacterId, cafeName, setCafeName, finish }}
      />
    </I18nProvider>
  );
}

interface InnerProps {
  step: number;
  setStep: (n: number) => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  name: string;
  setName: (s: string) => void;
  characterId: CharacterId;
  setCharacterId: (c: CharacterId) => void;
  cafeName: string;
  setCafeName: (s: string) => void;
  finish: () => void;
}

function OnboardingInner(p: InnerProps) {
  const { t } = useI18n();
  const [touched, setTouched] = useState(false);
  const canNext = p.step === 2 ? p.name.trim().length > 0 : p.step === 4 ? p.cafeName.trim().length > 0 : true;
  const next = () => {
    setTouched(true);
    if (!canNext) return;
    setTouched(false);
    p.setStep(p.step + 1);
  };

  return (
    <div className="pt-safe pb-safe flex min-h-dvh flex-col bg-gradient-to-b from-[#3DA2FF] via-[#7FC0FF] to-cream dark:from-[#0f4a85] dark:via-[#1b5d99]">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-6">
        <div className="mb-4 flex h-10 items-center justify-between">
          {p.step > 0 ? (
            <button type="button" onClick={() => p.setStep(p.step - 1)} className="grid size-10 place-items-center rounded-full bg-white/90 text-blue shadow-soft" aria-label={t('common.back')}>
              <IconBack />
            </button>
          ) : (
            <span />
          )}
          {p.step > 0 && p.step <= STEPS && (
            <div className="flex gap-1.5" aria-label={t('onboarding.step', { n: p.step, total: STEPS })}>
              {Array.from({ length: STEPS }).map((_, i) => (
                <span key={i} className={`h-2 rounded-full transition-all ${i < p.step ? 'w-6 bg-yellow' : 'w-2 bg-white/70'}`} />
              ))}
            </div>
          )}
          <span className="w-10" />
        </div>

        {/* The steps slide in sideways: keep that motion inside the column (no sideways page scroll). */}
        <div className="flex flex-1 flex-col overflow-x-clip">
        <AnimatePresence mode="wait">
          <motion.div
            key={p.step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.22 }}
            className="flex flex-1 flex-col"
          >
            {p.step === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <AppIcon size={120} className="float drop-shadow-xl low:size-[84px] short:hidden" />
                <div className="mt-6 max-w-full rounded-[28px] low:mt-4 short:mt-0 bg-white/95 px-6 py-5 shadow-card dark:bg-surface/95">
                  <Wordmark className="text-[2.5rem] min-[360px]:text-5xl" />
                  <p className="mt-3 font-display text-lg text-brown">{t('app.slogan')}</p>
                </div>
                <p className="mt-6 max-w-sm text-lg text-ink/80 low:mt-4">{t('onboarding.intro')}</p>
                <SleepingCat className="mt-4 w-40 low:hidden" />
              </div>
            )}
            {p.step === 1 && (
              <Panel title={t('onboarding.languageTitle')}>
                <div className="grid grid-cols-1 gap-3">
                  {LOCALES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => p.setLocale(l)}
                      aria-pressed={p.locale === l}
                      className={`flex h-16 items-center gap-3 rounded-2xl px-5 text-left font-display text-lg font-medium transition ${
                        p.locale === l ? 'bg-blue text-white shadow-[var(--shadow-button-blue)]' : 'bg-surface shadow-soft'
                      }`}
                    >
                      <span className="grid size-9 place-items-center rounded-full bg-cream text-sm font-bold text-brown">{l === 'pt-BR' ? 'PT' : 'EN'}</span>
                      {t(`languages.${l}`)}
                    </button>
                  ))}
                </div>
              </Panel>
            )}
            {p.step === 2 && (
              <Panel title={t('onboarding.nameTitle')}>
                <TextField value={p.name} onChange={p.setName} placeholder={t('onboarding.namePlaceholder')} maxLength={30} onEnter={next} error={touched && !canNext ? t('onboarding.required') : undefined} />
              </Panel>
            )}
            {p.step === 3 && (
              <Panel title={t('onboarding.characterTitle')}>
                <div className="grid grid-cols-2 gap-3 short:grid-cols-4">
                  {CHARACTERS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => p.setCharacterId(c)}
                      aria-pressed={p.characterId === c}
                      className={`flex flex-col items-center rounded-3xl p-3 transition ${
                        p.characterId === c ? 'bg-yellow/90 text-onyellow shadow-[var(--shadow-button)]' : 'bg-surface shadow-soft'
                      }`}
                    >
                      <Barista id={c} className="h-32 w-auto short:h-24" />
                      <span className="mt-1 font-display text-lg font-semibold">{t(`characters.${c}`)}</span>
                    </button>
                  ))}
                </div>
              </Panel>
            )}
            {p.step === 4 && (
              <Panel title={t('onboarding.cafeTitle')}>
                <TextField value={p.cafeName} onChange={p.setCafeName} placeholder={t('onboarding.cafePlaceholder')} maxLength={40} onEnter={next} error={touched && !canNext ? t('onboarding.required') : undefined} />
              </Panel>
            )}
            {p.step === 5 && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <h1 className="font-display text-3xl font-bold text-white drop-shadow">{t('onboarding.giftTitle')}</h1>
                <motion.div initial={{ scale: 0.85, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }} className="mt-6 w-full overflow-hidden rounded-[28px] border-4 border-surface shadow-card short:mt-3 short:max-w-xs">
                  <CafeScene equipped={STARTER_EQUIPPED} characterId={p.characterId} className="block w-full" title={p.cafeName} />
                </motion.div>
                <p className="mt-5 font-display text-2xl font-semibold text-brown">{p.cafeName}</p>
                <p className="mt-2 max-w-sm text-ink/80">{t('onboarding.giftText', { cafe: p.cafeName })}</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        </div>

        <div className="pt-6">
          {p.step < STEPS ? (
            <Button size="lg" className="w-full" onClick={next}>
              {p.step === 0 ? t('onboarding.start') : t('common.next')}
            </Button>
          ) : (
            <Button size="lg" className="w-full" onClick={p.finish}>
              {t('onboarding.open')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="mb-6 font-display text-3xl font-bold text-white drop-shadow-sm">{title}</h1>
      {children}
    </div>
  );
}

function TextField({
  value,
  onChange,
  placeholder,
  maxLength,
  onEnter,
  error,
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
  maxLength: number;
  onEnter: () => void;
  error?: string;
}) {
  return (
    <div>
      <input
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-label={placeholder}
        aria-invalid={!!error}
        className="h-16 w-full rounded-2xl border-4 border-surface bg-surface px-5 font-display text-xl text-ink shadow-soft outline-none placeholder:text-muted/60 focus:border-yellow"
      />
      {error && <p className="mt-2 font-semibold text-coral">{error}</p>}
    </div>
  );
}
