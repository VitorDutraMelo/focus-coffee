import { useState } from 'react';
import { IconChart } from '../art/icons';
import { CategoryDot } from '../art/illustrations';
import { BarChart } from '../components/BarChart';
import { Card, Chip, PageHeader } from '../components/ui';
import { goalOn } from '../domain/goals';
import { currentStreak, dayKey, longestStreak } from '../domain/stats';
import { categoryTotals, dailySeries, hourHistogram, monthlySeries, mostProductiveHour, rangeBounds, summary, type CategoryKey, type StatRange } from '../domain/statsRange';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

const RANGES: StatRange[] = ['today', 'week', 'month', 'total'];
const CATS: CategoryKey[] = ['work', 'study', 'personal', 'none'];

/** 5-step sequential ramp of the chart hue (light → dark); step 0 = no focus. */
export function heatStep(minutes: number, goal: number): number {
  if (minutes <= 0) return 0;
  const r = minutes / Math.max(1, goal);
  return r >= 1.5 ? 4 : r >= 1 ? 3 : r >= 0.5 ? 2 : 1;
}
const HEAT = ['bg-tint/5', 'bg-[color-mix(in_oklab,var(--color-chart)_25%,transparent)]', 'bg-[color-mix(in_oklab,var(--color-chart)_50%,transparent)]', 'bg-[color-mix(in_oklab,var(--color-chart)_78%,transparent)]', 'bg-[var(--color-chart)]'];

export function Stats() {
  const { state, now } = useGame();
  const { t, formatDate, formatNumber } = useI18n();
  const [range, setRange] = useState<StatRange>('week');
  const sum = summary(state, range, now);
  const { from, to } = rangeBounds(range, now, state.profile.createdAt);
  const mins = (n: number) => t('goals.minutes', { n: formatNumber(n) });
  const hours = hourHistogram(state.sessions, from, to);
  const best = mostProductiveHour(hours);
  const cats = categoryTotals(state.sessions, from, to);
  const catMax = Math.max(1, ...Object.values(cats));
  const catTotal = Object.values(cats).reduce((a, b) => a + b, 0);
  const days = dailySeries(state.sessions, now, range === 'month' ? 30 : 14);
  const months = monthlySeries(state.sessions, now, 6);
  const heat = dailySeries(state.sessions, now, 84);
  // Align the heatmap to start on a Monday.
  const pad = (new Date(heat[0].ts).getDay() + 6) % 7;
  const streak = currentStreak(state.sessions, now, state.goals.restDays);
  const longest = Math.max(state.bestStreak, longestStreak(state.sessions, state.goals.restDays));

  const tiles: [string, string][] = [
    [t('stats.focusTime'), mins(sum.minutes)],
    [t('profile.sessions'), formatNumber(sum.sessions)],
    [t('profile.tasksDone'), formatNumber(sum.tasks)],
    [t('stats.dailyAverage'), mins(sum.dailyAverage)],
    [t('goals.daysMet'), formatNumber(sum.goalDays)],
    [t('profile.currentStreak'), t('common.days', { n: streak })],
    [t('profile.bestStreak'), t('common.days', { n: longest })],
    [t('stats.bestHour'), best === null ? '—' : `${String(best).padStart(2, '0')}:00`],
  ];

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-5xl px-4">
        <PageHeader title={t('stats.title')} icon={<IconChart size={30} className="text-blue" />} onBack={() => navigate('profile')} backLabel={t('common.back')} />
        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label={t('stats.range')}>
          {RANGES.map((r) => (
            <Chip key={r} active={range === r} onClick={() => setRange(r)}>
              {t(`stats.ranges.${r}`)}
            </Chip>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([label, value]) => (
            <div key={label} className="rounded-3xl bg-surface p-4 shadow-soft">
              <div className="font-display text-2xl font-bold tabular">{value}</div>
              <div className="text-sm leading-tight text-muted">{label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold">{range === 'month' ? t('stats.last30') : t('stats.last14')}</h2>
            <BarChart
              title={range === 'month' ? t('stats.last30') : t('stats.last14')}
              highlight={dayKey(now)}
              bars={days.map((d, i) => ({
                key: d.key,
                label: formatDate(d.ts, { weekday: 'short', day: 'numeric', month: 'short' }),
                tick: i % (days.length > 14 ? 5 : 2) === days.length % 2 ? formatDate(d.ts, { day: 'numeric' }) : '',
                value: d.value,
                tip: `${formatDate(d.ts, { weekday: 'short', day: 'numeric', month: 'short' })}: ${mins(d.value)} · ${t('stats.goalShort', { n: goalOn(state.goals, d.key).daily })}`,
              }))}
            />
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold">{t('stats.monthly')}</h2>
            <BarChart
              title={t('stats.monthly')}
              highlight={months.at(-1)?.key}
              bars={months.map((m) => ({ key: m.key, label: formatDate(m.ts, { month: 'long', year: 'numeric' }), tick: formatDate(m.ts, { month: 'short' }), value: m.value, tip: `${formatDate(m.ts, { month: 'long' })}: ${mins(m.value)}` }))}
            />
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold">{t('stats.hours')}</h2>
            <p className="text-sm text-muted">{best === null ? t('stats.noData') : t('stats.bestHourText', { h: `${String(best).padStart(2, '0')}:00` })}</p>
            <BarChart
              title={t('stats.hours')}
              height={140}
              highlight={best === null ? undefined : `h${best}`}
              bars={hours.map((v, h) => ({ key: `h${h}`, label: `${String(h).padStart(2, '0')}:00`, tick: h % 6 === 0 ? `${h}h` : '', value: v, tip: `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00: ${mins(v)}` }))}
            />
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold">{t('stats.categories')}</h2>
            <ul className="mt-3 grid grid-cols-1 gap-3">
              {CATS.map((c) => (
                <li key={c}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-display font-semibold">
                      {c === 'none' ? <span className="size-3.5 rounded-full bg-tint/20" /> : <CategoryDot category={c} />}
                      {c === 'none' ? t('stats.noCategory') : t(`tasks.categories.${c}`)}
                    </span>
                    <span className="tabular text-muted">
                      {mins(cats[c])}
                      {catTotal > 0 && ` · ${Math.round((cats[c] / catTotal) * 100)}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-tint/5">
                    <div className="h-3 rounded-full bg-[var(--color-chart)]" style={{ width: `${(cats[c] / catMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="mt-4 p-5">
          <h2 className="font-display text-lg font-semibold">{t('stats.calendar')}</h2>
          <div className="no-scrollbar mt-3 overflow-x-auto">
            <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
              {Array.from({ length: pad }).map((_, i) => (
                <span key={`p${i}`} className="size-5" />
              ))}
              {heat.map((d) => {
                const goal = goalOn(state.goals, d.key).daily;
                return <span key={d.key} title={`${formatDate(d.ts, { day: 'numeric', month: 'short' })}: ${mins(d.value)}`} aria-label={`${formatDate(d.ts, { day: 'numeric', month: 'short' })}: ${mins(d.value)}`} className={`size-5 rounded-[5px] ${HEAT[heatStep(d.value, goal)]} ${d.key === dayKey(now) ? 'ring-2 ring-ink/40' : ''}`} />;
              })}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
            {t('stats.less')}
            {HEAT.map((c, i) => (
              <span key={i} className={`size-3.5 rounded ${c}`} />
            ))}
            {t('stats.more')}
          </div>
        </Card>
      </div>
    </div>
  );
}
