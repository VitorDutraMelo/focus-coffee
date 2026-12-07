import { useEffect, useRef, useState } from 'react';
import { Coin } from '../art/Brand';
import { Avatar } from '../art/Barista';
import { Flame, FocusClock, IconChart, IconCheck, IconSettings, Star } from '../art/icons';
import { AchievementBadge, PaletteArt } from '../art/illustrations';
import { StageCard } from '../components/StageCard';
import { Collection } from './Missions';
import { Card, ProgressBar } from '../components/ui';
import { ACHIEVEMENTS } from '../domain/achievements';
import { levelFromXp } from '../domain/economy';
import { completedFocus, currentStreak, longestStreak, tasksCompleted, totalFocusMinutes, weeklyMinutes, type WeekDay } from '../domain/stats';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

export function Profile({ section }: { section: string | null }) {
  const { state, now } = useGame();
  const { t, formatDate, formatNumber } = useI18n();
  const lvl = levelFromXp(state.xp);
  const achRef = useRef<HTMLElement>(null);
  const minutes = totalFocusMinutes(state.sessions);
  const week = weeklyMinutes(state.sessions, now);
  const streak = currentStreak(state.sessions, now, state.goals.restDays);
  const best = Math.max(state.bestStreak, longestStreak(state.sessions, state.goals.restDays));
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;

  useEffect(() => {
    if (section === 'achievements') achRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [section]);

  const stats: { label: string; value: string; icon: React.ReactNode; tint: string }[] = [
    { label: t('profile.totalHours'), value: (minutes / 60).toLocaleString(state.settings.locale, { maximumFractionDigits: 1 }), icon: <FocusClock size={24} />, tint: 'bg-[#FFE1DE]' },
    { label: t('profile.sessions'), value: formatNumber(completedFocus(state.sessions).length), icon: <Star size={24} />, tint: 'bg-butter' },
    { label: t('profile.tasksDone'), value: formatNumber(tasksCompleted(state)), icon: <IconCheck size={22} className="text-purple" />, tint: 'bg-purple-light' },
    { label: t('profile.coinsEarned'), value: formatNumber(state.wallet.totalEarned), icon: <Coin size={24} />, tint: 'bg-butter' },
    { label: t('profile.currentStreak'), value: formatNumber(streak), icon: <Flame size={24} />, tint: 'bg-[#FFE1CC]' },
    { label: t('profile.bestStreak'), value: formatNumber(best), icon: <Flame size={24} />, tint: 'bg-[#FFE1CC]' },
  ];

  return (
    <div className="pb-nav lg:pb-10">
      <div className="pt-safe bg-gradient-to-b from-[#2A97FF] to-[#7FC0FF] pb-20 lg:rounded-b-[40px]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 pt-4 text-white">
          <h1 className="flex-1 font-display text-2xl font-semibold">{t('profile.title')}</h1>
          <button type="button" onClick={() => navigate('stats')} className="grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft" aria-label={t('stats.open')}>
            <IconChart />
          </button>
          <button type="button" onClick={() => navigate('settings')} className="grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft" aria-label={t('nav.settings')}>
            <IconSettings />
          </button>
        </div>
      </div>
      <div className="relative z-10 mx-auto -mt-16 max-w-5xl px-4">
        <Card className="flex flex-col items-center p-5 text-center sm:flex-row sm:text-left">
          <div className="-mt-14 sm:mt-0">
            <Avatar id={state.profile.characterId} look={state.profile.style} size={104} />
          </div>
          <div className="mt-3 w-full min-w-0 flex-1 sm:ml-5 sm:mt-0">
            <h2 className="truncate font-display text-2xl font-bold">{state.profile.name}</h2>
            <p className="truncate text-muted">
              {state.profile.cafeName} · {t('profile.since', { date: formatDate(state.profile.createdAt, { month: 'short', year: 'numeric' }) })}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="shrink-0 rounded-full bg-purple px-3 py-1 font-display font-semibold text-white">{t('common.levelLong', { n: lvl.level })}</span>
              <ProgressBar value={lvl.progress} className="flex-1" />
              <span className="shrink-0 text-xs text-muted tabular">{t('home.xp', { cur: lvl.current, max: lvl.needed })}</span>
            </div>
            <button type="button" onClick={() => navigate('customize')} className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-cream px-4 font-display text-sm font-semibold">
              <PaletteArt size={22} />
              {t('customize.open')}
            </button>
          </div>
        </Card>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <StageCard />
          <Card className="p-5">
            <Collection className="" />
          </Card>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded-3xl bg-surface p-4 shadow-soft">
                <span className={`grid size-10 place-items-center rounded-xl ${s.tint}`}>{s.icon}</span>
                <div className="mt-2 font-display text-2xl font-bold tabular">{s.value}</div>
                <div className="text-sm leading-tight text-muted">{s.label}</div>
              </div>
            ))}
          </div>
          <WeeklyChart week={week} />
        </div>

        <section ref={achRef} className="mt-6 scroll-mt-6">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold">{t('profile.achievements')}</h2>
            <span className="text-sm text-muted">{t('profile.unlocked', { n: unlocked, total: ACHIEVEMENTS.length })}</span>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ACHIEVEMENTS.map((a) => {
              const at = state.achievements[a.id];
              const progress = Math.min(a.target, a.progress(state, now));
              return (
                <li key={a.id} className={`flex flex-col items-center rounded-3xl p-4 text-center shadow-soft ${at ? 'bg-surface' : 'bg-surface/60'}`}>
                  <AchievementBadge id={a.id} unlocked={!!at} size={72} />
                  <span className="mt-2 font-display font-semibold leading-tight">{t(`achievements.${a.id}.name`)}</span>
                  <span className="mt-1 text-xs leading-snug text-muted">{t(`achievements.${a.id}.desc`)}</span>
                  {at ? (
                    <span className="mt-2 text-xs font-bold text-[#3e8e41] dark:text-green-dark">{t('profile.unlockedOn', { date: formatDate(at) })}</span>
                  ) : (
                    <div className="mt-2 w-full">
                      <ProgressBar value={progress / a.target} color="bg-yellow" />
                      <span className="mt-1 block text-[11px] text-muted tabular">
                        {a.id === 'deepFocus' || a.id === 'fiftyHours' ? `${Math.floor(progress / 60)} / ${a.target / 60} h` : `${formatNumber(progress)} / ${formatNumber(a.target)}`}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Single-series bar chart: focus minutes for the last 7 days. */
function WeeklyChart({ week }: { week: WeekDay[] }) {
  const { t, formatDate } = useI18n();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(60, ...week.map((d) => d.minutes));
  const total = week.reduce((s, d) => s + d.minutes, 0);
  const W = 320;
  const H = 170;
  const top = 26;
  const base = H - 26;
  const slot = W / 7;
  const barW = 26;
  const shown = active ?? 6;

  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="font-display text-lg font-semibold">{t('profile.weekly')}</h3>
        <span className="text-sm text-muted">{t('profile.weeklyTotal', { n: total })}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={t('profile.weeklyTotal', { n: total })} onMouseLeave={() => setActive(null)}>
        {[0.5, 1].map((f) => (
          <line key={f} x1="0" x2={W} y1={base - (base - top) * f} y2={base - (base - top) * f} stroke="#2D2A26" strokeOpacity="0.07" strokeDasharray="3 4" />
        ))}
        <line x1="0" x2={W} y1={base} y2={base} stroke="#2D2A26" strokeOpacity="0.15" />
        {week.map((d, i) => {
          const h = d.minutes > 0 ? Math.max(6, ((base - top) * d.minutes) / max) : 0;
          const x = i * slot + (slot - barW) / 2;
          const isToday = i === 6;
          return (
            <g key={d.key}>
              {/* hit target bigger than the mark */}
              <rect
                x={i * slot}
                y={0}
                width={slot}
                height={H}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                tabIndex={0}
                aria-label={`${formatDate(d.date, { weekday: 'long' })}: ${d.minutes} ${t('common.min')}`}
              />
              {h > 0 && (
                <path
                  d={`M${x} ${base}V${base - h + 4}a4 4 0 0 1 4-4h${barW - 8}a4 4 0 0 1 4 4V${base}z`}
                  fill={isToday ? '#1A8CFF' : '#8CC6FF'}
                  opacity={active === null || active === i ? 1 : 0.55}
                  pointerEvents="none"
                />
              )}
              <text x={i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize="12" fill={isToday ? '#2D2A26' : '#7D746A'} fontWeight={isToday ? 800 : 600} pointerEvents="none">
                {formatDate(d.date, { weekday: 'narrow' })}
              </text>
            </g>
          );
        })}
        {total > 0 && (() => {
          const d = week[shown];
          const h = d.minutes > 0 ? Math.max(6, ((base - top) * d.minutes) / max) : 0;
          const cx = Math.min(W - 34, Math.max(34, shown * slot + slot / 2));
          return (
            <g pointerEvents="none">
              <rect x={cx - 32} y={base - h - 26} width="64" height="20" rx="10" fill="#2D2A26" />
              <text x={cx} y={base - h - 12} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">
                {d.minutes} {t('common.min')}
              </text>
            </g>
          );
        })()}
      </svg>
      <table className="sr-only">
        <tbody>
          {week.map((d) => (
            <tr key={d.key}>
              <th>{formatDate(d.date, { weekday: 'long', day: 'numeric', month: 'short' })}</th>
              <td>
                {d.minutes} {t('common.min')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
