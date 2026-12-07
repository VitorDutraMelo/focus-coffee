import { Card, ProgressBar } from './ui';
import { levelFromXp } from '../domain/economy';
import { cafeStage, nextStage, STAGES } from '../domain/evolution';
import { completedFocus } from '../domain/stats';
import { useI18n } from '../i18n';
import { useGame } from '../store/GameProvider';

/** Café evolution: current stage, what it adds, and progress to the next one. */
export function StageCard() {
  const { state } = useGame();
  const { t } = useI18n();
  const stage = cafeStage(state);
  const cur = STAGES[stage - 1];
  const next = nextStage(state);
  const level = levelFromXp(state.xp).level;
  const sessions = completedFocus(state.sessions).length;
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">{t('stages.title')}</h2>
        <span className="text-sm text-muted">{t('stages.current', { n: stage })}</span>
      </div>
      <ol className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        {STAGES.map((s) => (
          <li key={s.stage} className={`h-2.5 flex-1 rounded-full ${s.stage <= stage ? 'bg-yellow' : 'bg-tint/10'}`} />
        ))}
      </ol>
      <p className="mt-3 font-display text-xl font-bold text-brown">{t(`stages.names.${cur.key}`)}</p>
      <p className="text-sm text-muted">{t(`stages.descs.${cur.key}`)}</p>
      {next ? (
        <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl bg-cream p-3">
          <p className="font-display font-semibold">{t('stages.next', { stage: t(`stages.names.${next.stage.key}`) })}</p>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="w-28 shrink-0 tabular">{t('stages.level', { cur: Math.min(level, next.stage.level), need: next.stage.level })}</span>
            <ProgressBar value={next.levelProgress} color="bg-purple" className="flex-1" />
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="w-28 shrink-0 tabular">{t('stages.sessions', { cur: Math.min(sessions, next.stage.sessions), need: next.stage.sessions })}</span>
            <ProgressBar value={next.sessionProgress} color="bg-blue" className="flex-1" />
          </div>
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-butter p-3 font-display font-semibold">{t('stages.top')}</p>
      )}
    </Card>
  );
}
