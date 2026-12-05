import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AppIcon, Wordmark } from './art/Brand';
import { AchievementBadge } from './art/illustrations';
import { BottomNav, SideNav } from './components/Nav';
import { Button, Modal, ToastProvider } from './components/ui';
import { detectLocale, I18nProvider, useI18n } from './i18n';
import { newId } from './lib/id';
import { registerServiceWorker } from './lib/pwa';
import { navigate, useLocation } from './lib/router';
import { unlockAudio } from './lib/sound';
import { useApplyTheme } from './lib/theme';
import { useNativeBridge } from './native/bridge';
import { useAmbientPreference } from './components/AmbientPanel';
import { Customize } from './screens/Customize';
import { Focus, RewardModal } from './screens/Focus';
import { Goals } from './screens/Goals';
import { Missions } from './screens/Missions';
import { Stats } from './screens/Stats';
import { Premium } from './screens/Premium';
import { useMonetizationBridge } from './monetization/bridge';
import { CelebrationModal, Confetti } from './components/Celebration';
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
  const { act, state } = useGame();
  return (
    <div className="flex min-h-dvh">
      <SideNav active={route} />
      <main className="min-w-0 flex-1">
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
      <RewardModal
        onBreak={(kind) => {
          unlockAudio();
          act({ type: 'dismissReward' });
          act({ type: 'startTimer', id: newId('s'), kind, minutes: kind === 'shortBreak' ? state.settings.timer.shortBreak : state.settings.timer.longBreak, taskId: null, mode: state.settings.lastMode });
          navigate('focus');
        }}
      />
      <AchievementPopup />
      <CelebrationModal />
    </div>
  );
}

function AchievementPopup() {
  const { state, act } = useGame();
  const { t } = useI18n();
  const id = state.pendingReward ? undefined : state.pendingAchievements[0];
  return (
    <Modal open={!!id} onClose={() => act({ type: 'dismissAchievement' })}>
      {id && (
        <div className="relative text-center">
          <Confetti />
          <p className="font-display text-lg font-semibold text-purple">{t('achievements.unlockedToast')}</p>
          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} className="mx-auto my-4 w-fit">
            <AchievementBadge id={id} unlocked size={128} />
          </motion.div>
          <h2 className="font-display text-3xl font-bold">{t(`achievements.${id}.name`)}</h2>
          <p className="mt-1 text-muted">{t(`achievements.${id}.desc`)}</p>
          <Button size="lg" className="mt-6 w-full" onClick={() => act({ type: 'dismissAchievement' })}>
            {t('common.confirm')}
          </Button>
        </div>
      )}
    </Modal>
  );
}

let applyUpdate: (() => void) | null = null;
const updateListeners = new Set<() => void>();
registerServiceWorker((apply) => {
  applyUpdate = apply;
  updateListeners.forEach((l) => l());
});

function StorageBanner() {
  const { banner, dismissBanner } = useGame();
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
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6">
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
        {hasUpdate && (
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
