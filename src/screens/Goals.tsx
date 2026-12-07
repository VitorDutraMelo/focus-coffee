import { useState } from 'react';
import { IconCheck } from '../art/icons';
import { TargetArt } from '../art/illustrations';
import { Button, Card, Chip, PageHeader, ProgressBar, ProgressRing, useToast } from '../components/ui';
import { DAILY_PRESETS, GOAL_MAX_DAILY, GOAL_MAX_WEEKLY, GOAL_MIN, dailyGoalDays, goalOn, isRestDay, isValidGoal, minutesInWeek, personalRecords, weeklyGoalWeeks } from '../domain/goals';
import { addDays, currentStreak, dayKey, keyToTs, longestStreak, minutesByDay } from '../domain/stats';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

const WEEKLY_PRESETS = [150, 300, 600, 900];
/** Monday-first week, matching weekly goals. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export interface CalendarCell {
  key: string;
  day: number;
  inMonth: boolean;
  minutes: number;
  goal: number;
  met: boolean;
  rest: boolean;
  future: boolean;
}

/** 6×7 grid (Monday first) for the month containing `monthTs`. */
export function monthGrid(monthTs: number, sessions: Parameters<typeof minutesByDay>[0], goals: Parameters<typeof goalOn>[0], now: number): CalendarCell[] {
  const first = new Date(monthTs);
  first.setDate(1);
  first.setHours(12, 0, 0, 0);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first.getTime(), -offset);
  const by = minutesByDay(sessions);
  const today = dayKey(now);
  return Array.from({ length: 42 }, (_, i) => {
    const ts = addDays(start, i);
    const d = new Date(ts);
    const key = dayKey(ts);
    const minutes = by.get(key) ?? 0;
    const goal = goalOn(goals, key).daily;
    return { key, day: d.getDate(), inMonth: d.getMonth() === first.getMonth(), minutes, goal, met: minutes >= goal, rest: isRestDay(goals, ts), future: key > today };
  });
}

export function Goals() {
  const { state, act, now } = useGame();
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const g = state.goals;
  const [daily, setDaily] = useState(g.daily);
  const [weekly, setWeekly] = useState(g.weekly);
  const [rest, setRest] = useState<number[]>(g.restDays);
  const [custom, setCustom] = useState(!(DAILY_PRESETS as readonly number[]).includes(g.daily));
  const [month, setMonth] = useState(now);

  const todayKey = dayKey(now);
  const todayMin = minutesByDay(state.sessions).get(todayKey) ?? 0;
  const weekMin = minutesInWeek(state.sessions, now);
  const goalToday = goalOn(g, todayKey);
  const dayPct = todayMin / goalToday.daily;
  const weekPct = weekMin / goalToday.weekly;
  const records = personalRecords(state.sessions);
  const daysMet = dailyGoalDays(state.sessions, g).length;
  const weeksMet = weeklyGoalWeeks(state.sessions, g).length;
  const valid = isValidGoal(daily, weekly, rest);
  const dirty = daily !== g.daily || weekly !== g.weekly || rest.join() !== g.restDays.join();

  const save = () => {
    const err = act({ type: 'setGoals', daily, weekly, restDays: [...rest].sort() });
    if (err) toast(t('goals.invalid'), { tone: 'error' });
    else toast(t('goals.saved'), { icon: <IconCheck size={18} className="text-green-dark" /> });
  };

  const cells = monthGrid(month, state.sessions, g, now);
  const shiftMonth = (n: number) => {
    const d = new Date(month);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    setMonth(d.getTime());
  };
  const history = [...g.history].filter((h) => h.from !== '0000-01-01').sort((a, b) => b.from.localeCompare(a.from));

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-5xl px-4">
        <PageHeader title={t('goals.title')} icon={<TargetArt size={34} />} onBack={() => navigate('home')} backLabel={t('common.back')} />

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="flex items-center gap-5 p-5">
            <ProgressRing value={dayPct} size={128} color={dayPct >= 1 ? '#4FA85A' : '#1A8CFF'}>
              <div>
                <div className="font-display text-3xl font-bold tabular">{t('goals.percent', { n: Math.min(999, Math.round(dayPct * 100)) })}</div>
                <div className="text-xs text-muted">{t('goals.today')}</div>
              </div>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold">{t('goals.daily')}</h2>
              <p className="text-muted tabular">{t('goals.ofGoal', { cur: todayMin, goal: goalToday.daily })}</p>
              {dayPct >= 1 && <p className="celebrate mt-2 inline-flex rounded-full bg-green-light px-3 py-1 font-display text-sm font-semibold text-green-dark">{t('goals.reached')}</p>}
              {isRestDay(g, now) && <p className="mt-2 text-sm text-muted">{t('goals.legendRest')}</p>}
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">{t('goals.weekly')}</h2>
              <span className="font-display text-xl font-bold tabular">{t('goals.percent', { n: Math.min(999, Math.round(weekPct * 100)) })}</span>
            </div>
            <p className="text-muted tabular">{t('goals.ofGoal', { cur: weekMin, goal: goalToday.weekly })}</p>
            <ProgressBar value={weekPct} color={weekPct >= 1 ? 'bg-green-dark' : 'bg-blue'} className="mt-3 h-4" />
            {weekPct >= 1 && <p className="celebrate mt-3 inline-flex rounded-full bg-green-light px-3 py-1 font-display text-sm font-semibold text-green-dark">{t('goals.reached')}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <Mini value={daysMet} label={t('goals.daysMet')} />
              <Mini value={weeksMet} label={t('goals.weeksMet')} />
            </div>
          </Card>
        </div>

        <Card className="mt-4 p-5">
          <h2 className="font-display text-lg font-semibold">{t('goals.daily')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {DAILY_PRESETS.map((m) => (
              <Chip
                key={m}
                active={!custom && daily === m}
                onClick={() => {
                  setCustom(false);
                  setDaily(m);
                }}
              >
                {t('goals.minutes', { n: m })}
              </Chip>
            ))}
            <Chip active={custom} onClick={() => setCustom(true)}>
              {t('goals.custom')}
            </Chip>
          </div>
          {custom && (
            <label className="mt-3 block">
              <span className="text-sm text-muted">{t('goals.customHint', { min: GOAL_MIN, max: GOAL_MAX_DAILY })}</span>
              <input type="number" inputMode="numeric" min={GOAL_MIN} max={GOAL_MAX_DAILY} value={daily} onChange={(e) => setDaily(Math.round(Number(e.target.value)))} className="mt-1 h-12 w-40 rounded-2xl bg-cream px-4 font-display text-lg outline-none focus:ring-2 focus:ring-blue" />
            </label>
          )}

          <h2 className="mt-6 font-display text-lg font-semibold">{t('goals.weekly')}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {WEEKLY_PRESETS.map((m) => (
              <Chip key={m} active={weekly === m} onClick={() => setWeekly(m)}>
                {t('goals.minutes', { n: m })}
              </Chip>
            ))}
            <label className="flex items-center gap-2">
              <span className="sr-only">{t('goals.weeklyHint', { min: GOAL_MIN, max: GOAL_MAX_WEEKLY })}</span>
              <input type="number" inputMode="numeric" min={GOAL_MIN} max={GOAL_MAX_WEEKLY} value={weekly} onChange={(e) => setWeekly(Math.round(Number(e.target.value)))} className="h-10 w-28 rounded-full bg-cream px-4 font-display outline-none focus:ring-2 focus:ring-blue" />
            </label>
          </div>
          <p className="mt-1 text-sm text-muted">{t('goals.weeklyHint', { min: GOAL_MIN, max: GOAL_MAX_WEEKLY })}</p>

          <h2 className="mt-6 font-display text-lg font-semibold">{t('goals.restDays')}</h2>
          <p className="text-sm text-muted">{t('goals.restHint')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {WEEK_ORDER.map((d) => (
              <Chip key={d} active={rest.includes(d)} onClick={() => setRest(rest.includes(d) ? rest.filter((x) => x !== d) : [...rest, d])} activeClass="bg-purple text-white shadow-[0_3px_0_0_#5e40d8]">
                {t(`goals.weekdaysShort.${d}` as never)}
              </Chip>
            ))}
          </div>
          {!valid && <p className="mt-3 text-sm font-semibold text-coral">{t('goals.invalid')}</p>}
          <Button className="mt-5 w-full sm:w-auto" disabled={!valid || !dirty} onClick={save}>
            {t('goals.save')}
          </Button>
        </Card>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <h2 className="font-display text-lg font-semibold">{t('goals.calendar')}</h2>
              <div className="-mr-2 ml-auto flex items-center gap-1">
                <button type="button" onClick={() => shiftMonth(-1)} aria-label={t('goals.prevMonth')} className="grid size-10 place-items-center rounded-full hover:bg-tint/5">
                  ‹
                </button>
                <span className="min-w-32 text-center font-display font-semibold">{((d) => d.charAt(0).toUpperCase() + d.slice(1))(formatDate(month, { month: 'long', year: 'numeric' }))}</span>
                <button type="button" onClick={() => shiftMonth(1)} aria-label={t('goals.nextMonth')} className="grid size-10 place-items-center rounded-full hover:bg-tint/5">
                  ›
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">
              {WEEK_ORDER.map((d) => (
                <span key={d}>{t(`goals.weekdaysShort.${d}` as never)}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1" role="grid">
              {cells.map((c) => {
                const cls = c.future || !c.inMonth ? 'text-muted/50' : c.met ? 'bg-green-dark text-white' : c.minutes > 0 ? 'bg-yellow/40' : c.rest ? 'bg-purple-light text-purple' : 'bg-tint/5';
                return (
                  <div
                    key={c.key}
                    role="gridcell"
                    title={`${c.key}: ${t('goals.ofGoal', { cur: c.minutes, goal: c.goal })}`}
                    className={`grid aspect-square place-items-center rounded-xl text-sm font-semibold tabular ${cls} ${c.key === todayKey ? 'ring-2 ring-blue' : ''} ${c.inMonth ? '' : 'opacity-40'}`}
                  >
                    {c.day}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
              <Legend cls="bg-green-dark" label={t('goals.legendMet')} />
              <Legend cls="bg-yellow/40" label={t('goals.legendPartial')} />
              <Legend cls="bg-purple-light" label={t('goals.legendRest')} />
            </div>
          </Card>

          <div className="grid grid-cols-1 content-start gap-4">
            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold">{t('goals.records')}</h2>
              <dl className="mt-3 grid grid-cols-2 gap-2">
                <Rec label={t('goals.bestDay')} value={t('goals.minutes', { n: records.bestDayMinutes })} sub={records.bestDay ? formatDate(keyToTs(records.bestDay)) : undefined} />
                <Rec label={t('goals.bestWeek')} value={t('goals.minutes', { n: records.bestWeekMinutes })} />
                <Rec label={t('goals.longestSession')} value={t('goals.minutes', { n: records.longestSession })} />
                <Rec label={t('goals.mostSessions')} value={String(records.mostSessionsInDay)} />
                <Rec label={t('profile.currentStreak')} value={t('common.days', { n: currentStreak(state.sessions, now, g.restDays) })} />
                <Rec label={t('profile.bestStreak')} value={t('common.days', { n: Math.max(state.bestStreak, longestStreak(state.sessions, g.restDays)) })} />
              </dl>
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold">{t('goals.history')}</h2>
              {history.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t('goals.noHistory')}</p>
              ) : (
                <ul className="mt-2 grid grid-cols-1 gap-2">
                  {history.slice(0, 8).map((h) => (
                    <li key={h.from} className="rounded-2xl bg-cream px-3 py-2 text-sm">
                      {t('goals.historyItem', { date: formatDate(keyToTs(h.from)), daily: h.daily, weekly: h.weekly })}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function Mini({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-cream p-2">
      <div className="font-display text-2xl font-bold text-brown tabular">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

function Rec({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-cream p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-display text-lg font-bold tabular">{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-3 rounded ${cls}`} />
      {label}
    </span>
  );
}
