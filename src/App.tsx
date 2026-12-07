import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AppIcon, Wordmark } from './art/Brand';
import { BottomNav, SideNav } from './components/Nav';
import { Button, ToastProvider } from './components/ui';
import { detectLocale, I18nProvider, useI18n } from './i18n';
import { registerServiceWorker } from './lib/pwa';
import { useLocation } from './lib/router';
import { useApplyTheme } from './lib/theme';
import { useNativeBridge } from './native/bridge';
import { useAmbientPreference } from './components/AmbientPanel';
import { Customize } from './screens/Customize';
import { Focus } from './screens/Focus';
import { Goals } from './screens/Goals';
import { Missions } from './screens/Missions';
import { Stats } from './screens/Stats';
import { Premium } from './screens/Premium';
import { useMonetizationBridge } from './monetization/bridge';
import { PopupHost } from './components/PopupHost';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { Profile } from './screens/Profile';
import { Settings } from './screens/Settings';
import { Shop } from './screens/Shop';
import { Tasks } from './screens/Tasks';
import { GameProvider, useGame } from './store/GameProvider';

export default function App() {
  return (
    <GameProvider fallback={<Splash />}>
      <LocalizedApp />
    </GameProvider>
  );
}

function LocalizedApp() {
  const { state, act, now } = useGame();
  useMonetizationBridge(state, act, now);
  const theme = useApplyTheme(state.settings.theme);
  const { route } = useLocation();
  // Light status-bar icons over the blue header of Home/onboarding and in dark mode.
  useNativeBridge(state, theme, !state.onboarded || route === 'home');
  useAmbientPreference();
  useEffect(() => {
    document.documentElement.lang = state.settings.locale;
  }, [state.settings.locale]);
  useEffect(() => {
    try {
      localStorage.setItem('fc-theme', state.settings.theme);
    } catch {
      /* the hint only avoids a flash on start-up */
    }
  }, [state.settings.theme]);
  return (
    <I18nProvider locale={state.settings.locale}>
      <ToastProvider>
        {state.onboarded ? <Shell /> : <Onboarding />}
        <StorageBanner />
      </ToastProvider>
    </I18nProvider>
  );
}

function Shell() {
  const { route, params } = useLocation();
  return (
    <div className="flex min-h-dvh">
      <SideNav active={route} />
      <main className="pl-safe pr-safe min-w-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={route} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {route === 'home' && <Home />}
            {route === 'tasks' && <Tasks />}
            {route === 'focus' && <Focus taskParam={params.get('task')} />}
            {route === 'shop' && <Shop />}
            {route === 'profile' && <Profile section={params.get('section')} />}
            {route === 'settings' && <Settings section={params.get('section')} />}
            {route === 'goals' && <Goals />}
            {route === 'missions' && <Missions />}
            {route === 'customize' && <Customize />}
            {route === 'stats' && <Stats />}
            {route === 'premium' && <Premium />}
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomNav active={route} />
      <PopupHost />
    </div>
  );
}


let applyUpdate: (() => void) | null = null;
const updateListeners = new Set<() => void>();
registerServiceWorker((apply) => {
  applyUpdate = apply;
  updateListeners.forEach((l) => l());
});

function StorageBanner() {
  const { banner, dismissBanner, state } = useGame();
  // Never during a focus session: reloading is safe (the timer is kept by timestamps) but it interrupts.
  const focusing = state.activeTimer?.kind === 'focus';
  const { t } = useI18n();
  const [hasUpdate, setHasUpdate] = useState(!!applyUpdate);
  useEffect(() => {
    const l = () => setHasUpdate(true);
    updateListeners.add(l);
    return () => {
      updateListeners.delete(l);
    };
  }, []);
  const text = banner ? t(`storage.${banner}`) : null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+env(safe-area-inset-bottom))] z-50 short:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      <AnimatePresence>
        {text && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            role="alert"
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-3xl bg-ink px-5 py-3 text-sm text-surface shadow-card"
          >
            <span className="flex-1">{text}</span>
            <button type="button" onClick={dismissBanner} className="font-bold text-yellow">
              {t('common.close')}
            </button>
          </motion.div>
        )}
        {hasUpdate && !focusing && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-surface py-2 pl-5 pr-2 text-sm shadow-card"
          >
            <span>{t('storage.updateReady')}</span>
            <Button size="sm" onClick={() => applyUpdate?.()}>
              {t('storage.reload')}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Splash() {
  return (
    <I18nProvider locale={detectLocale()}>
      <SplashInner />
    </I18nProvider>
  );
}

function SplashInner() {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-[#3DA2FF] to-cream">
      <div className="flex flex-col items-center gap-4">
        <AppIcon size={110} className="float drop-shadow-xl" />
        <div className="rounded-3xl bg-white/90 px-5 py-3 shadow-soft">
          <Wordmark className="text-4xl" />
        </div>
        <p className="font-display text-brown">{t('app.loading')}</p>
      </div>
    </div>
  );
}
