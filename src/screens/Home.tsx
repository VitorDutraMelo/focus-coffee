import { motion } from 'framer-motion';
import { useState } from 'react';
import { SoundArt } from '../art/sounds';
import { AmbientPanel } from '../components/AmbientPanel';
import { Modal } from '../components/ui';
import { useAmbient } from '../lib/ambient';
import { dayPhaseAt } from '../lib/dayPhase';
import { AppIcon } from '../art/Brand';
import { Avatar } from '../art/Barista';
import { CafeScene } from '../art/CafeScene';
import { Flame, IconPlay, IconSettings, Star } from '../art/icons';
import { CategoryDot, ShopBag, TaskBoxArt } from '../art/illustrations';
import { Button, Card, CoinPill, ProgressBar } from '../components/ui';
import { levelFromXp } from '../domain/economy';
import { currentStreak, sessionsOnDay, weeklyMinutes } from '../domain/stats';
import { formatClock, remainingMs } from '../domain/timer';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

export function Home() {
  const { state, now } = useGame();
  const { t } = useI18n();
  const lvl = levelFromXp(state.xp);
  const streak = currentStreak(state.sessions, now);
  const todayMinutes = weeklyMinutes(state.sessions, now).at(-1)?.minutes ?? 0;
  const pending = state.tasks.filter((x) => !x.done);
  const nextTask = [...pending].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))[0];
  const timer = state.activeTimer;
  const phase = dayPhaseAt(now);
  const night = phase === 'night';
  const [soundsOpen, setSoundsOpen] = useState(false);
  const amb = useAmbient();
  const working = !!timer && timer.kind === 'focus' && timer.pausedAt === null;

  return (
    <div className="pb-32 lg:pb-10">
      {/* Blue header area, as in the reference */}
      <div
        className={`pt-safe relative bg-gradient-to-b pb-16 transition-colors duration-700 lg:rounded-b-[40px] ${
          night ? 'from-[#1D4E9E] to-[#3B78C9]' : 'from-[#2A97FF] to-[#5AB0FF]'
        }`}
      >
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <header className="flex h-12 items-center justify-between text-white lg:hidden">
            <div className="flex items-center gap-2">
              <AppIcon size={34} />
              <span className="font-display text-2xl font-semibold">{t('app.name')}</span>
            </div>
            <button type="button" onClick={() => navigate('settings')} className="grid size-11 place-items-center rounded-full hover:bg-white/15" aria-label={t('nav.settings')}>
              <IconSettings size={26} />
            </button>
          </header>

          <div className="mt-3 flex items-center gap-3">
            <button type="button" onClick={() => navigate('profile')} aria-label={t('nav.profile')}>
              <Avatar id={state.profile.characterId} size={64} />
            </button>
            <div className="min-w-0 flex-1 rounded-full bg-surface px-4 py-2 shadow-soft">
              <div className="flex items-baseline justify-between gap-2">
                <span className="shrink-0 font-display text-lg font-semibold">{t('common.level', { n: lvl.level })}</span>
                <span className="truncate text-[11px] text-muted tabular">{t('home.xp', { cur: lvl.current, max: lvl.needed })}</span>
              </div>
              <ProgressBar value={lvl.progress} className="mt-1" />
            </div>
            <CoinPill amount={state.wallet.balance} onPlus={() => navigate('focus')} />
          </div>
          <p className="mt-2 font-display text-lg font-medium text-white/95">
            {t(`phases.${phase}`)}, {state.profile.name}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="inline-flex h-11 items-center gap-2 rounded-full bg-surface px-5 font-display text-lg font-medium shadow-soft">
              <Flame />
              {t('home.streak')}
              <span className="font-bold text-coral">{streak === 1 ? t('common.day', { n: streak }) : t('common.days', { n: streak })}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-12 grid max-w-5xl gap-5 px-4 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[32px] border-4 border-surface bg-surface shadow-card">
            <CafeScene
              equipped={state.cafe.equipped}
              characterId={state.profile.characterId}
              className="block w-full"
              title={state.profile.cafeName}
              phase={phase}
              activity={working ? 'working' : 'idle'}
            />
            <div className="flex items-center justify-between gap-2 bg-cream px-4 py-2.5">
              <span className="truncate font-display text-lg font-semibold text-brown">{state.profile.cafeName}</span>
              <span className="shrink-0 text-sm text-muted">{t('home.focusedToday', { n: todayMinutes })}</span>
            </div>
          </motion.div>

          <div className="relative z-10 -mt-4 px-4">
            {timer ? (
              <Button size="xl" className="w-full" onClick={() => navigate('focus')}>
                <IconPlay size={26} />
                {t('home.resumeFocus')} · <span className="tabular">{formatClock(remainingMs(timer, now))}</span>
              </Button>
            ) : (
              <Button size="xl" className="w-full" onClick={() => navigate('focus')}>
                <IconPlay size={28} />
                {t('home.startFocus')}
              </Button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-3">
            <Shortcut label={t('nav.tasks')} onClick={() => navigate('tasks')} icon={<TaskBoxArt size={34} />} />
            <Shortcut label={t('nav.shop')} onClick={() => navigate('shop')} icon={<ShopBag size={34} />} />
            <Shortcut label={t('home.achievements')} onClick={() => navigate('profile', { section: 'achievements' })} icon={<Star size={34} />} />
            <Shortcut
              label={t('ambient.open')}
              onClick={() => setSoundsOpen(true)}
              icon={
                <span className="relative">
                  <SoundArt id={amb.status === 'playing' ? amb.id : 'lofi'} size={34} />
                  {amb.status === 'playing' && <span className="absolute -right-1 -top-1 size-3 rounded-full bg-green-dark ring-2 ring-surface" />}
                </span>
              }
            />
          </div>
          <Modal open={soundsOpen} onClose={() => setSoundsOpen(false)} title={t('ambient.title')}>
            <p className="mb-4 text-sm text-muted">{t('ambient.subtitle')}</p>
            <AmbientPanel compact />
          </Modal>
        </div>

        {/* Side column (below on phones) */}
        <div className="grid content-start gap-4">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-muted">{t('home.today')}</h2>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Stat value={String(sessionsOnDay(state.sessions, now))} label={t('profile.sessions')} />
              <Stat value={`${todayMinutes}`} label={t('common.min')} />
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-muted">{t('home.nextTask')}</h2>
            {nextTask ? (
              <button
                type="button"
                className="mt-2 flex w-full items-center gap-3 rounded-2xl bg-cream p-3 text-left"
                onClick={() => navigate('focus', { task: nextTask.id })}
              >
                <CategoryDot category={nextTask.category} size={18} />
                <span className="min-w-0 flex-1 truncate font-display text-lg">{nextTask.title}</span>
                <span className="grid size-9 place-items-center rounded-full bg-yellow text-onyellow">
                  <IconPlay size={16} />
                </span>
              </button>
            ) : (
              <p className="mt-2 text-muted">{t('home.noTasks')}</p>
            )}
          </Card>
          <p className="px-2 text-center text-sm text-muted">{t('home.tip')}</p>
        </div>
      </div>
    </div>
  );
}

function Shortcut({ label, icon, onClick }: { label: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-24 min-w-0 flex-col items-center justify-center gap-1.5 rounded-3xl bg-surface px-1 font-display font-medium shadow-soft transition active:scale-95"
    >
      {icon}
      <span className="w-full truncate text-center text-[13px] sm:text-sm">{label}</span>
    </button>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-cream p-3 text-center">
      <div className="font-display text-3xl font-bold text-brown tabular">{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
}
