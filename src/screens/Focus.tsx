import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Coin } from '../art/Brand';
import { CatInCup, SleepingCat } from '../art/Cat';
import { FocusClock, IconBack, IconChart, IconPause, IconPlay, IconSound, IconStop } from '../art/icons';
import { AmbientPanel } from '../components/AmbientPanel';
import { useAmbient } from '../lib/ambient';
import { CategoryDot } from '../art/illustrations';
import { Button, Card, Chip, ConfirmModal, Modal, ToggleRow, useToast } from '../components/ui';
import { focusMinutesFor, MODES } from '../domain/timerModes';
import { coinsForMinutes, CUSTOM_MAX_MINUTES, CUSTOM_MIN_MINUTES, isValidCustomMinutes, PRESET_MINUTES } from '../domain/economy';
import { durationMs, formatClock, remainingMs } from '../domain/timer';
import type { TimerKind, TimerMode } from '../domain/types';
import { useI18n, type TKey } from '../i18n';
import { newId } from '../lib/id';
import { requestNotificationPermission } from '../lib/notify';
import { navigate } from '../lib/router';
import { unlockAudio, playChime } from '../lib/sound';
import { useGame } from '../store/GameProvider';
import { RewardedAdButton } from '../components/RewardedAd';

const KIND_LABEL: Record<TimerKind, TKey> = { focus: 'focus.focusTime', shortBreak: 'focus.shortBreak', longBreak: 'focus.longBreak' };

export function Focus({ taskParam }: { taskParam: string | null }) {
  const { state, now, act, finishedBreak, clearFinishedBreak } = useGame();
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const [mode, setMode] = useState<TimerMode>(state.settings.lastMode);
  const [picked, setPicked] = useState<number>(25);
  const prefs = state.settings.timer;
  const minutes = focusMinutesFor(mode, prefs, picked);
  const setMinutes = setPicked;
  const [customOpen, setCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState('30');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const pendingTasks = state.tasks.filter((x) => !x.done);
  const [taskId, setTaskId] = useState<string>(() => (taskParam && pendingTasks.some((x) => x.id === taskParam) ? taskParam : ''));
  const historyRef = useRef<HTMLDivElement>(null);
  const [soundsOpen, setSoundsOpen] = useState(false);
  const amb = useAmbient();

  const timer = state.activeTimer;

  const start = (kind: TimerKind, mins: number) => {
    unlockAudio();
    if (state.settings.notifications) void requestNotificationPermission();
    const err = act({ type: 'startTimer', id: newId('s'), kind, minutes: mins, taskId: kind === 'focus' ? taskId || null : null, mode });
    if (err) toast(t(err === 'timerRunning' ? 'focus.timerRunning' : 'focus.invalidDuration'), { tone: 'error' });
  };

  const remaining = timer ? remainingMs(timer, now) : minutes * 60_000;
  const progress = timer ? 1 - remaining / durationMs(timer) : 0;
  const paused = timer?.pausedAt != null;
  const linkedTask = timer?.taskId ? state.tasks.find((x) => x.id === timer.taskId) : null;
  const history = [...state.sessions].reverse().slice(0, 30);

  return (
    <div className="pb-32 lg:pb-10">
      <div className="pt-safe relative overflow-hidden bg-gradient-to-b from-[#2A97FF] via-[#8CC6FF] to-[#E7DEFF] pb-6 lg:rounded-b-[40px]">
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <header className="flex h-12 items-center justify-between text-white">
            <button type="button" onClick={() => navigate('home')} className="grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft" aria-label={t('common.back')}>
              <IconBack />
            </button>
            <h1 className="font-display text-2xl font-semibold">{t('focus.title')}</h1>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSoundsOpen(true)}
                className="relative grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft"
                aria-label={t('ambient.title')}
              >
                <IconSound />
                {amb.status === 'playing' && <span className="absolute right-0.5 top-0.5 size-3 rounded-full bg-green-dark ring-2 ring-surface" />}
              </button>
              <button
                type="button"
                onClick={() => navigate('stats')}
                className="grid size-11 place-items-center rounded-full bg-surface text-purple shadow-soft"
                aria-label={t('stats.open')}
              >
                <IconChart />
              </button>
            </div>
          </header>
          <div className="relative mx-auto mt-2 w-full max-w-[280px]">
            <Sparkle className="left-2 top-10" />
            <Sparkle className="right-4 top-2" delay={1.2} />
            <CatInCup className="w-full drop-shadow-lg" awake={!timer || paused} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4">
        <div className="-mt-2 text-center">
          <div className="relative inline-block">
            <motion.div
              key={timer ? 'run' : 'idle'}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`font-display text-[clamp(4.2rem,20vw,6.5rem)] font-bold leading-none tracking-tight text-ink tabular ${paused ? 'opacity-50' : ''}`}
              role="timer"
              aria-live="off"
            >
              {formatClock(remaining)}
            </motion.div>
          </div>
          <div className="mt-3 flex justify-center">
            <span className="inline-flex h-10 items-center gap-2 rounded-full bg-purple-light px-5 font-display text-lg font-medium text-ink">
              <FocusClock />
              {timer ? (paused ? t('focus.paused') : t(KIND_LABEL[timer.kind])) : t('focus.focusTime')}
            </span>
          </div>
          {timer && (
            <div className="mx-auto mt-4 h-3 max-w-sm overflow-hidden rounded-full bg-tint/10">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-yellow to-[#FF9F43]" animate={{ width: `${progress * 100}%` }} transition={{ ease: 'linear', duration: 0.5 }} />
            </div>
          )}
        </div>

        {!timer ? (
          <>
            <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label={t('focus.mode')}>
              {MODES.map((m) => (
                <Chip key={m} active={mode === m} onClick={() => setMode(m)}>
                  {t(`focus.modes.${m}`)}
                </Chip>
              ))}
            </div>
            <p className="mt-2 px-1 text-sm text-muted">
              {mode === 'pomodoro'
                ? t('focus.modeHint.pomodoro', { focus: prefs.pomodoroFocus, short: prefs.shortBreak, long: prefs.longBreak, every: prefs.longEvery })
                : mode === 'deep'
                  ? t('focus.modeHint.deep', { n: prefs.deepMinutes })
                  : mode === 'custom'
                    ? t('focus.modeHint.custom', { min: CUSTOM_MIN_MINUTES, max: CUSTOM_MAX_MINUTES })
                    : t('focus.modeHint.classic')}
            </p>
            {mode === 'classic' && (
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {PRESET_MINUTES.map((m) => (
                  <DurationButton key={m} active={picked === m} onClick={() => setMinutes(m)} big={String(m)} small={t('common.min')} />
                ))}
              </div>
            )}
            {mode === 'custom' && (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <DurationButton active big={String(picked)} small={t('common.min')} onClick={() => undefined} />
                <DurationButton
                  active={false}
                  onClick={() => {
                    setCustomValue(String(picked));
                    setCustomOpen(true);
                  }}
                  big="+"
                  small={t('focus.setDuration')}
                />
              </div>
            )}
            {(mode === 'pomodoro' || mode === 'deep') && (
              <div className="mt-3 grid grid-cols-1">
                <DurationButton active big={String(minutes)} small={t('common.min')} onClick={() => navigate('settings', { section: 'timer' })} />
              </div>
            )}
            <div className="mt-3 grid gap-2 rounded-3xl bg-surface p-3 shadow-soft">
              <ToggleRow checked={prefs.autoBreak} onChange={(v) => act({ type: 'updateSettings', patch: { timer: { ...prefs, autoBreak: v } } })} label={t('focus.autoBreak')} />
              <ToggleRow checked={prefs.autoFocus} onChange={(v) => act({ type: 'updateSettings', patch: { timer: { ...prefs, autoFocus: v } } })} label={t('focus.autoFocus')} />
              {prefs.autoFocus && <p className="px-1 text-xs text-muted">{t('focus.autoHint')}</p>}
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block px-1 font-display text-sm font-medium text-muted">{t('focus.linkTask')}</span>
              <select
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                className="h-12 w-full appearance-none rounded-2xl border-2 border-surface bg-surface px-4 font-display text-base shadow-soft outline-none focus:border-blue"
              >
                <option value="">{t('focus.noTask')}</option>
                {pendingTasks.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
            </label>

            <Card className="relative mt-4 overflow-hidden p-4 text-center">
              <div className="flex items-center justify-center gap-2 font-display text-2xl font-bold">
                <Coin size={34} className="float" />
                {t('focus.reward', { n: coinsForMinutes(minutes) })}
              </div>
              <p className="mt-1 text-sm text-muted">{t('focus.rewardHint')}</p>
            </Card>

            <Button size="xl" className="mt-5 w-full" onClick={() => start('focus', minutes)}>
              <IconPlay size={28} />
              {t('focus.start')}
            </Button>
          </>
        ) : (
          <div className="mt-6">
            {timer.mode && timer.mode !== 'classic' && (
              <p className="mb-3 text-center font-display font-semibold text-purple">
                {t(`focus.modes.${timer.mode}`)}
                {timer.mode === 'pomodoro' && ` · ${t('focus.cycle', { n: Math.min(prefs.longEvery, (timer.cycle ?? 0) + (timer.kind === 'focus' ? 1 : 0)), total: prefs.longEvery })}`}
              </p>
            )}
            {linkedTask && (
              <div className="mb-4 flex items-center justify-center gap-2 text-muted">
                <CategoryDot category={linkedTask.category} />
                <span className="truncate font-display">{linkedTask.title}</span>
              </div>
            )}
            <Card className="p-4 text-center">
              {timer.kind === 'focus' ? (
                <div className="flex items-center justify-center gap-2 font-display text-xl font-bold">
                  <Coin size={28} />
                  {t('focus.reward', { n: coinsForMinutes(timer.minutes) })}
                </div>
              ) : (
                <p className="text-muted">{t('focus.breakHint')}</p>
              )}
            </Card>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button variant="white" size="lg" onClick={() => setConfirmCancel(true)}>
                <IconStop size={22} />
                {t('focus.cancelSession')}
              </Button>
              {paused ? (
                <Button size="lg" onClick={() => act({ type: 'resumeTimer' })}>
                  <IconPlay size={22} />
                  {t('focus.resume')}
                </Button>
              ) : (
                <Button variant="blue" size="lg" onClick={() => act({ type: 'pauseTimer' })}>
                  <IconPause size={22} />
                  {t('focus.pause')}
                </Button>
              )}
            </div>
          </div>
        )}

        <section ref={historyRef} className="mt-10 scroll-mt-6">
          <h2 className="mb-3 font-display text-xl font-semibold">{t('focus.history')}</h2>
          {history.length === 0 ? (
            <Card className="flex flex-col items-center p-6 text-center text-muted">
              <SleepingCat width={130} pet={state.profile.pet} />
              <p className="mt-2">{t('focus.noHistory')}</p>
            </Card>
          ) : (
            <ul className="grid gap-2">
              {history.map((s) => {
                const task = s.taskId ? state.tasks.find((x) => x.id === s.taskId) : null;
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-soft">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl font-display font-bold ${s.status === 'completed' ? 'bg-green-light text-green-dark' : 'bg-tint/5 text-muted'}`}>
                      {s.minutes}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display font-medium">
                        {t(KIND_LABEL[s.kind])}
                        {task ? ` · ${task.title}` : ''}
                      </div>
                      <div className="text-xs text-muted">
                        {formatDate(s.endedAt, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} ·{' '}
                        {s.status === 'completed' ? t('focus.completed') : t('focus.cancelled')}
                      </div>
                    </div>
                    {s.coins > 0 && <span className="inline-flex items-center gap-1 font-display font-bold"><Coin size={18} />+{s.coins}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <Modal open={customOpen} onClose={() => setCustomOpen(false)} title={t('focus.customTitle')}>
        <input
          type="number"
          inputMode="numeric"
          min={CUSTOM_MIN_MINUTES}
          max={CUSTOM_MAX_MINUTES}
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
          aria-label={t('focus.customTitle')}
          className="h-16 w-full rounded-2xl border-4 border-surface bg-surface text-center font-display text-4xl font-bold shadow-soft outline-none focus:border-yellow"
        />
        <p className="mt-2 text-center text-sm text-muted">{t('focus.customHint', { min: CUSTOM_MIN_MINUTES, max: CUSTOM_MAX_MINUTES })}</p>
        {isValidCustomMinutes(Number(customValue)) && (
          <p className="mt-2 flex items-center justify-center gap-1 font-display font-bold">
            <Coin size={20} /> {t('focus.reward', { n: coinsForMinutes(Number(customValue)) })}
          </p>
        )}
        <Button
          size="lg"
          className="mt-5 w-full"
          disabled={!isValidCustomMinutes(Number(customValue))}
          onClick={() => {
            setMinutes(Number(customValue));
            setCustomOpen(false);
          }}
        >
          {t('common.confirm')}
        </Button>
      </Modal>

      <Modal open={soundsOpen} onClose={() => setSoundsOpen(false)} title={t('ambient.title')}>
        <p className="mb-4 text-sm text-muted">{t('ambient.subtitle')}</p>
        <AmbientPanel compact />
      </Modal>

      <ConfirmModal
        open={confirmCancel}
        title={t('focus.cancelSession')}
        message={t('focus.cancelConfirm')}
        confirmLabel={t('focus.cancelSession')}
        cancelLabel={t('focus.keep')}
        danger
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          act({ type: 'cancelTimer' });
          setConfirmCancel(false);
        }}
      />

      <Modal open={!!finishedBreak && !state.pendingReward} onClose={clearFinishedBreak} title={t('focus.breakDoneTitle')}>
        <p className="mb-5 text-muted">{t('focus.breakDoneText')}</p>
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            clearFinishedBreak();
            start('focus', minutes);
          }}
        >
          {t('focus.startFocusAgain')}
        </Button>
      </Modal>
    </div>
  );
}

function DurationButton({ active, onClick, big, small }: { active: boolean; onClick: () => void; big: string; small: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-20 flex-col items-center justify-center rounded-3xl font-display transition ${
        active ? 'bg-gradient-to-b from-[#3DA2FF] to-[#1A8CFF] text-white shadow-[var(--shadow-button-blue)]' : 'bg-surface text-ink shadow-soft'
      }`}
    >
      <span className="text-3xl font-bold leading-none">{big}</span>
      <span className={`mt-1 max-w-full truncate px-1 text-xs sm:text-sm ${active ? 'text-white/85' : 'text-muted'}`}>{small}</span>
    </button>
  );
}

function Sparkle({ className = '', delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 20 20" className={`sparkle absolute size-6 ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <path d="M10 0l2.4 7.6L20 10l-7.6 2.4L10 20l-2.4-7.6L0 10l7.6-2.4z" fill="#FFE066" />
    </svg>
  );
}

/** Celebration shown after a focus session completes (also after reopening the app). */
export function RewardModal({ onBreak }: { onBreak?: (kind: 'shortBreak' | 'longBreak') => void }) {
  const { state, act } = useGame();
  const { t } = useI18n();
  const reward = state.pendingReward;
  const played = useRef<string | null>(null);
  useEffect(() => {
    if (reward && played.current !== reward.sessionId && state.settings.sound) {
      played.current = reward.sessionId;
      window.setTimeout(() => playChime('coin'), 400);
    }
  }, [reward, state.settings.sound]);

  return (
    <Modal open={!!reward} onClose={() => act({ type: 'dismissReward' })} dismissable={false}>
      <AnimatePresence>
        {reward && (
          <div className="relative text-center">
            <div className="pointer-events-none absolute inset-x-0 top-6 h-0">
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.span
                  key={i}
                  className="absolute left-1/2 top-0"
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                  animate={{ x: Math.cos((i / 12) * Math.PI * 2) * 130, y: Math.sin((i / 12) * Math.PI * 2) * 90 - 20, opacity: 0, scale: 1 }}
                  transition={{ duration: 1.2, delay: 0.15, ease: 'easeOut' }}
                >
                  <Coin size={26} />
                </motion.span>
              ))}
            </div>
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }} className="mx-auto w-fit">
              <Coin size={96} />
            </motion.div>
            <h2 className="mt-3 font-display text-3xl font-bold">{t('focus.rewardTitle')}</h2>
            <p className="mt-1 text-muted">{t('focus.rewardText')}</p>
            <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 }} className="mt-2 font-display text-4xl font-bold text-yellow-dark">
              {t('focus.reward', { n: reward.coins })}
            </motion.p>
            <p className="mt-1 font-display font-semibold text-purple">+{reward.xp} XP</p>
            {reward.leveledUpTo && (
              <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }} className="mx-auto mt-3 w-fit rounded-full bg-purple px-4 py-2 font-display font-semibold text-white">
                {t('focus.levelUp', { n: reward.leveledUpTo })}
              </motion.p>
            )}
            <RewardedAdButton className="mt-5" />
            <Button size="lg" className="mt-4 w-full" onClick={() => act({ type: 'dismissReward' })}>
              {t('focus.collect')}
            </Button>
            {onBreak && !state.activeTimer && (
              <div className="mt-3">
                <p className="mb-2 text-sm text-muted">{t('focus.takeBreak')}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="white" size="sm" onClick={() => onBreak('shortBreak')}>
                    {t('focus.breakN', { n: state.settings.timer.shortBreak })}
                  </Button>
                  <Button variant="white" size="sm" onClick={() => onBreak('longBreak')}>
                    {t('focus.breakN', { n: state.settings.timer.longBreak })}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
