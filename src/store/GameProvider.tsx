import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createInitialState, reduce, type Action, type GameError } from '../domain/game';
import { endsAt } from '../domain/timer';
import { reconcileEquipped } from '../domain/monetization';
import type { ActiveTimer, GameState } from '../domain/types';
import { loadState, requestPersistentStorage, saveState, snapshot, StorageError } from '../storage/db';
import { detectLocale, translate } from '../i18n';
import { levelFromXp } from '../domain/economy';
import { feedback } from '../lib/feedback';
import { pushPopup } from '../lib/popups';
import { showNotification } from '../lib/notify';

export type Banner = 'saveError' | 'unavailable' | 'conflict' | 'recovered' | null;

/** Actions the UI may dispatch: the store injects `now` (and ids) itself where needed. */
type Distribute<T> = T extends unknown ? Omit<T, 'now'> : never;
export type UiAction = Distribute<Action>;

interface GameContextValue {
  state: GameState;
  now: number;
  act: (action: UiAction) => GameError | undefined;
  replaceState: (next: GameState, reason: 'pre-import' | 'pre-reset' | 'pre-restore') => Promise<void>;
  banner: Banner;
  dismissBanner: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);
const CHANNEL = 'focus-coffee-sync';
/** A timer end noticed later than this happened while the app was away. */
const LATE_MS = 10_000;
const STALE_BREAK_MS = 15 * 60_000;

export function GameProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [banner, setBanner] = useState<Banner>(null);

  const stateRef = useRef<GameState | null>(null);
  const revisionRef = useRef(0);
  const persistentRef = useRef(true);
  const savingRef = useRef<Promise<void>>(Promise.resolve());
  const dirtyRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await loadState();
      revisionRef.current = res.revision;
      if (res.state) {
        stateRef.current = res.state;
        setState(res.state);
      }
    } catch {
      /* keep what we have */
    }
  }, []);

  // Save queue: one write at a time, always writing the latest state.
  const persist = useCallback(() => {
    if (!persistentRef.current) return;
    dirtyRef.current = true;
    savingRef.current = savingRef.current.then(async () => {
      if (!dirtyRef.current || !stateRef.current) return;
      dirtyRef.current = false;
      try {
        revisionRef.current = await saveState(stateRef.current, revisionRef.current);
        channelRef.current?.postMessage({ revision: revisionRef.current });
      } catch (e) {
        if (e instanceof StorageError && e.code === 'conflict') {
          // Another tab saved newer data: never overwrite it — load it instead.
          await reload();
          setBanner('conflict');
        } else {
          setBanner('saveError');
        }
      }
    });
  }, [reload]);

  const onTimerCompleted = useCallback((done: ActiveTimer, s: GameState, at: number) => {
    const kind = done.kind;
    const locale = s.settings.locale;
    const endedAt = endsAt(done) ?? at;
    // Ended while the app was closed or hidden: the notification already said so, nothing plays late.
    const late = at - endedAt > LATE_MS;
    feedback(kind === 'focus' ? 'focusDone' : 'breakDone', { sound: s.settings.sound, vibrate: s.settings.notify.vibrate, chime: s.settings.chime }, late);
    // With an automatic cycle the next timer is already running: no "break over" pop-up.
    // A break that ended long ago isn't announced either.
    if (kind !== 'focus' && !s.activeTimer && at - endedAt < STALE_BREAK_MS) {
      pushPopup({ kind: 'breakDone', id: done.id, focusMinutes: done.focusLength ?? 25 });
    }
    const wanted = kind === 'focus' ? s.settings.notify.session : s.settings.notify.break;
    if (s.settings.notifications && wanted && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      void showNotification(
        translate(locale, 'focus.notifyTitle'),
        translate(locale, kind === 'focus' ? 'focus.notifyFocus' : 'focus.notifyBreak'),
      );
    }
  }, []);

  const act = useCallback(
    (action: UiAction): GameError | undefined => {
      const prev = stateRef.current;
      if (!prev) return undefined;
      const t = Date.now();
      const result = reduce(prev, { ...action, now: t } as Action);
      if (result.state !== prev) {
        stateRef.current = result.state;
        setState(result.state);
        setNow(t);
        persist();
        const finished = prev.activeTimer && result.state.activeTimer?.id !== prev.activeTimer.id && action.type === 'tick';
        if (finished && prev.activeTimer) onTimerCompleted(prev.activeTimer, result.state, t);
        // A level reached outside a session reward (e.g. a mission's XP) gets its own pop-up.
        const level = levelFromXp(result.state.xp).level;
        if (level > levelFromXp(prev.xp).level && result.state.pendingReward?.leveledUpTo !== level) {
          pushPopup({ kind: 'levelUp', id: String(level), level });
        }
      }
      return result.error;
    },
    [persist, onTimerCompleted],
  );

  const replaceState = useCallback(
    async (next: GameState, reason: 'pre-import' | 'pre-reset' | 'pre-restore') => {
      if (persistentRef.current) {
        await savingRef.current;
        await snapshot(reason);
      }
      // Purchases belong to this device's Google Play account, not to the imported/restored data.
      const current = stateRef.current;
      const merged = current ? reconcileEquipped({ ...next, entitlements: current.entitlements }, Date.now()) : next;
      stateRef.current = merged;
      setState(merged);
      persist();
      await savingRef.current;
    },
    [persist],
  );

  // Initial load (with recovery of a timer that finished while the app was closed).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let initial: GameState;
      try {
        const res = await loadState();
        revisionRef.current = res.revision;
        initial = res.state ?? createInitialState(detectLocale());
        if (res.recoveredFromCorruption) setBanner('recovered');
        void requestPersistentStorage();
      } catch {
        persistentRef.current = false;
        initial = createInitialState(detectLocale());
        setBanner('unavailable');
      }
      if (cancelled) return;
      stateRef.current = initial;
      setState(initial);
      const t = Date.now();
      const res = reduce(initial, { type: 'tick', now: t });
      if (res.state !== initial) {
        stateRef.current = res.state;
        setState(res.state);
        persist();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [persist]);

  // Cross-tab sync.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (e: MessageEvent<{ revision: number }>) => {
      if (e.data?.revision > revisionRef.current) void reload();
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [reload]);

  // Ticker: re-render every second while a timer runs; the truth is always the timestamps.
  const timer = state?.activeTimer ?? null;
  useEffect(() => {
    if (!timer || timer.pausedAt !== null) return;
    const tick = () => {
      setNow(Date.now());
      act({ type: 'tick' });
    };
    const interval = window.setInterval(tick, 1000);
    const end = endsAt(timer);
    // A precise one-shot at the end time helps background tabs finish on time.
    const timeout = end ? window.setTimeout(tick, Math.max(0, end - Date.now()) + 50) : undefined;
    const onVisible = () => tick();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      window.clearInterval(interval);
      if (timeout) window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [timer, act]);

  // Keep "today" fresh for streak/stat displays even without a timer.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const dismissBanner = useCallback(() => setBanner(null), []);
  if (!state) return <>{fallback}</>;
  return (
    <GameContext.Provider value={{ state, now, act, replaceState, banner, dismissBanner }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const v = useContext(GameContext);
  if (!v) throw new Error('useGame must be used inside GameProvider');
  return v;
}
