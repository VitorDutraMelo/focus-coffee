import { motion } from 'framer-motion';
import { Coin } from '../art/Brand';
import { IconCheck } from '../art/icons';
import { MissionArt, MugArt } from '../art/illustrations';
import { Button, Card, PageHeader, ProgressBar, useToast } from '../components/ui';
import { activeMissions, COLLECTIBLES, type ActiveMission } from '../domain/missions';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

export function timeLeft(ms: number): { unit: 'hours' | 'days'; n: number } {
  const h = Math.max(1, Math.ceil(ms / 3_600_000));
  return h > 48 ? { unit: 'days', n: Math.ceil(h / 24) } : { unit: 'hours', n: h };
}

export function Missions() {
  const { state, now } = useGame();
  const { t } = useI18n();
  const list = activeMissions(state, now);
  const daily = list.filter((m) => m.def.period === 'day');
  const weekly = list.filter((m) => m.def.period === 'week');
  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-3xl px-4">
        <PageHeader title={t('missions.title')} icon={<MissionArt size={34} />} onBack={() => navigate('home')} backLabel={t('common.back')} />
        <p className="mt-3 text-sm text-muted">{t('missions.fair')}</p>
        <Section title={t('missions.daily')} list={daily} now={now} />
        <Section title={t('missions.weekly')} list={weekly} now={now} hint={t('missions.weeklyBonus')} />
        <Collection />
      </div>
    </div>
  );
}

function Section({ title, list, now, hint }: { title: string; list: ActiveMission[]; now: number; hint?: string }) {
  const { t } = useI18n();
  const left = list[0] ? timeLeft(list[0].endsAt - now) : null;
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {left && <span className="text-sm text-muted">{t('missions.endsIn', { time: t(`missions.${left.unit}`, { n: left.n }) })}</span>}
      </div>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <ul className="mt-3 grid grid-cols-1 gap-3">
        {list.map((m) => (
          <MissionRow key={m.key} m={m} />
        ))}
      </ul>
    </section>
  );
}

function MissionRow({ m }: { m: ActiveMission }) {
  const { act } = useGame();
  const { t, formatNumber } = useI18n();
  const toast = useToast();
  const claim = () => {
    const err = act({ type: 'claimMission', key: m.key });
    if (!err) toast(t('missions.claimedToast', { coins: m.def.coins, xp: m.def.xp }), { icon: <Coin size={20} /> });
  };
  const minutes = m.def.id.includes('focus') || m.def.id === 'w-hours5';
  return (
    <motion.li layout>
      <Card className={`flex items-center gap-4 p-4 ${m.claimed ? 'opacity-70' : ''}`}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-tight">{t(`missions.names.${m.def.id}`)}</p>
          <div className="mt-2 flex items-center gap-2">
            <ProgressBar value={m.progress / m.def.target} color={m.done ? 'bg-green-dark' : 'bg-purple'} className="flex-1" />
            <span className="shrink-0 text-xs text-muted tabular">
              {formatNumber(m.progress)} / {formatNumber(m.def.target)}
              {minutes ? ` ${t('common.min')}` : ''}
            </span>
          </div>
          <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-brown">
            <Coin size={16} />
            {t('missions.reward', { coins: m.def.coins, xp: m.def.xp })}
          </p>
        </div>
        {m.claimed ? (
          <span className="inline-flex h-10 items-center gap-1 rounded-full bg-green-light px-3 font-display text-sm font-semibold text-green-dark">
            <IconCheck size={16} />
            {t('missions.claimed')}
          </span>
        ) : (
          <Button size="sm" disabled={!m.done} onClick={claim} className={m.done ? 'celebrate' : ''}>
            {t('missions.claim')}
          </Button>
        )}
      </Card>
    </motion.li>
  );
}

export function Collection({ className = 'mt-8' }: { className?: string }) {
  const { state } = useGame();
  const { t } = useI18n();
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{t('collectibles.title')}</h2>
        <span className="text-sm text-muted">{t('collectibles.count', { n: state.collectibles.length, total: COLLECTIBLES.length })}</span>
      </div>
      {state.collectibles.length === 0 && <p className="text-sm text-muted">{t('collectibles.empty')}</p>}
      <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {COLLECTIBLES.map((id) => {
          const owned = state.collectibles.includes(id);
          return (
            <li key={id} className="flex flex-col items-center rounded-2xl bg-surface p-2 shadow-soft">
              <MugArt id={id} size={48} owned={owned} />
              <span className="mt-1 line-clamp-1 text-center text-[11px] text-muted">{owned ? t(`collectibles.names.${id}`) : '?'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
