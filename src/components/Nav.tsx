import { motion } from 'framer-motion';
import { AppIcon, Wordmark } from '../art/Brand';
import { IconCrown, IconFocus, IconHome, IconProfile, IconSettings, IconShop, IconTasks } from '../art/icons';
import { useI18n, type TKey } from '../i18n';
import { navigate, type Route } from '../lib/router';
import { useGame } from '../store/GameProvider';
import { formatClock, remainingMs } from '../domain/timer';

const ITEMS: { route: Route; label: TKey; Icon: typeof IconHome }[] = [
  { route: 'home', label: 'nav.home', Icon: IconHome },
  { route: 'tasks', label: 'nav.tasks', Icon: IconTasks },
  { route: 'focus', label: 'nav.focus', Icon: IconFocus },
  { route: 'shop', label: 'nav.shop', Icon: IconShop },
  { route: 'profile', label: 'nav.profile', Icon: IconProfile },
];

/** Fixed blue bottom bar (phones & tablets). */
export function BottomNav({ active }: { active: Route }) {
  const { t } = useI18n();
  const { state, now } = useGame();
  const timer = state.activeTimer;
  return (
    <nav className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-40 lg:hidden" aria-label="Main" data-audit-skip-contrast>
      <div className="mx-auto max-w-2xl px-3 pb-2 short:pb-1.5">
        <ul className="flex items-stretch justify-between rounded-[28px] bg-gradient-to-b from-[#2A97FF] to-[#1A8CFF] p-1.5 shadow-[0_10px_30px_-10px_rgba(26,140,255,0.8)]">
          {ITEMS.map(({ route, label, Icon }) => {
            const on = active === route;
            return (
              <li key={route} className="flex-1">
                <button
                  type="button"
                  onClick={() => navigate(route)}
                  aria-current={on ? 'page' : undefined}
                  className={`relative flex h-16 w-full flex-col items-center justify-center gap-0.5 rounded-[22px] short:h-11 short:flex-row short:gap-1.5 font-display text-[13px] font-medium ${
                    on ? 'text-blue' : 'text-white/95'
                  }`}
                >
                  {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-[22px] bg-surface shadow-soft" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                  <span className="relative">
                    <Icon size={24} className="short:size-5" />
                    {route === 'focus' && timer && !on && (
                      <span className="absolute -right-2 -top-1 size-2.5 rounded-full bg-yellow ring-2 ring-blue" />
                    )}
                  </span>
                  <span className="relative tabular">
                    {route === 'focus' && timer && !on ? formatClock(remainingMs(timer, now)) : t(label)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

/** Left rail on large screens: the desktop layout is not a stretched phone. */
export function SideNav({ active }: { active: Route }) {
  const { t } = useI18n();
  const { state, now } = useGame();
  const timer = state.activeTimer;
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-2 bg-gradient-to-b from-[#2A97FF] to-[#1477E8] p-5 text-white lg:flex">
      <div className="mb-6 flex items-center gap-3 rounded-3xl bg-white/95 p-3 shadow-soft dark:bg-surface/95">
        <AppIcon size={44} />
        <Wordmark className="text-2xl" stacked />
      </div>
      {[...ITEMS, { route: 'premium' as Route, label: 'premium.open' as TKey, Icon: IconCrown }, { route: 'settings' as Route, label: 'nav.settings' as TKey, Icon: IconSettings }].map(({ route, label, Icon }) => {
        const on = active === route;
        return (
          <button
            key={route}
            type="button"
            onClick={() => navigate(route)}
            aria-current={on ? 'page' : undefined}
            data-audit-skip-contrast
            className={`relative flex h-14 items-center gap-3 rounded-2xl px-4 font-display text-lg font-medium transition-colors ${on ? 'text-blue' : 'hover:bg-white/10'}`}
          >
            {on && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-2xl bg-surface shadow-soft" />}
            <Icon size={24} className="relative" />
            <span className="relative">{t(label)}</span>
            {route === 'focus' && timer && (
              <span className={`relative ml-auto rounded-full px-2 py-0.5 text-sm tabular ${on ? 'bg-blue-light' : 'bg-white/20'}`}>
                {formatClock(remainingMs(timer, now))}
              </span>
            )}
          </button>
        );
      })}
      <p className="mt-auto px-2 text-sm text-white/80">{t('app.slogan')}</p>
    </aside>
  );
}
