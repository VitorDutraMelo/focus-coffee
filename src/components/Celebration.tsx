import { motion } from 'framer-motion';
import { AchievementBadge } from '../art/illustrations';
import { STAGES } from '../domain/evolution';
import type { Celebration } from '../domain/types';
import { useI18n } from '../i18n';
import { useGame } from '../store/GameProvider';
import { Button, Modal } from './ui';

const COLORS = ['#FFC83D', '#1A8CFF', '#F25F7A', '#8ED081', '#7A5AF8'];

/** Deterministic confetti layout (no randomness, so renders are stable). */
export function confettiPieces(n = 28) {
  return Array.from({ length: n }, (_, i) => ({
    left: `${(i * 37) % 100}%`,
    delay: `${((i * 53) % 60) / 100}s`,
    color: COLORS[i % COLORS.length],
    rotate: (i * 47) % 360,
  }));
}

export function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden" aria-hidden="true">
      {confettiPieces().map((p, i) => (
        <span key={i} className="confetti-piece" style={{ left: p.left, animationDelay: p.delay, background: p.color, transform: `rotate(${p.rotate}deg)` }} />
      ))}
    </div>
  );
}

function content(c: Celebration, t: ReturnType<typeof useI18n>['t']) {
  if (c.type === 'dailyGoal') return { title: t('celebrate.dailyGoal'), text: t('celebrate.dailyGoalText'), badge: 'goalGetter' as const };
  if (c.type === 'weeklyGoal') return { title: t('celebrate.weeklyGoal'), text: t('celebrate.weeklyGoalText'), badge: 'weeklyWin' as const };
  const key = STAGES[c.stage - 1]?.key ?? 'cozyCorner';
  return { title: t('celebrate.stage'), text: t('celebrate.stageText', { stage: t(`stages.names.${key}`) }), badge: key === 'firstCoffee' ? ('firstCoffee' as const) : key };
}

/** Goal and café-stage celebrations, shown after rewards and achievements. */
export function CelebrationModal() {
  const { state, act } = useGame();
  const { t } = useI18n();
  const c = state.pendingReward || state.pendingAchievements.length ? undefined : state.pendingCelebrations[0];
  const info = c ? content(c, t) : null;
  return (
    <Modal open={!!c} onClose={() => act({ type: 'dismissCelebration' })}>
      {info && (
        <div className="relative text-center">
          <Confetti />
          <motion.div initial={{ scale: 0, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} className="mx-auto my-4 w-fit">
            <AchievementBadge id={info.badge} unlocked size={128} />
          </motion.div>
          <h2 className="font-display text-3xl font-bold">{info.title}</h2>
          <p className="mt-1 text-muted">{info.text}</p>
          <Button size="lg" className="mt-6 w-full" onClick={() => act({ type: 'dismissCelebration' })}>
            {t('celebrate.great')}
          </Button>
        </div>
      )}
    </Modal>
  );
}
