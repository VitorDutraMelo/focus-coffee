// Pop-up queue (V1.2.1). Important events are shown one at a time, in a fixed order, and
// never on top of a dialog the user opened (task editor, confirmations…): they wait until
// it closes. Rewards, achievements and celebrations come from the saved game state (so they
// survive a closed app); the others are short-lived and live in this in-memory queue.
import { useSyncExternalStore } from 'react';

export type LocalPopup =
  | { kind: 'breakDone'; id: string; focusMinutes: number }
  | { kind: 'levelUp'; id: string; level: number }
  | { kind: 'purchase'; id: string; product: string }
  | { kind: 'subscriptionExpired'; id: string }
  | { kind: 'update'; id: string; update: import('../update/checker').AvailableUpdate };

export type StatePopup = { kind: 'reward' } | { kind: 'achievement' } | { kind: 'celebration' };
export type Popup = StatePopup | LocalPopup;
export type PopupKind = Popup['kind'];

/** Display order: a purchase answers what the user just did; then the session reward
 *  (which already includes any level-up), achievements, goal/stage celebrations, a level-up
 *  earned elsewhere (missions) and finally "break over". */
export const POPUP_ORDER: PopupKind[] = ['purchase', 'reward', 'achievement', 'celebration', 'levelUp', 'breakDone', 'subscriptionExpired', 'update'];
/** Never shown while a focus session runs (or is paused): they wait until it ends. */
export const DEFERRED_DURING_FOCUS: PopupKind[] = ['levelUp', 'subscriptionExpired', 'update'];
export const MAX_LOCAL_POPUPS = 6;
/** Pause after a pop-up has fully left the screen before the next one arrives. */
export const POPUP_GAP_MS = 150;
/** Safety net if a closing animation never reports its end. */
export const POPUP_EXIT_FALLBACK_MS = 1500;

export interface PopupCandidates {
  reward: boolean;
  achievement: boolean;
  celebration: boolean;
  local: LocalPopup[];
  /** A dialog the user opened is on screen. */
  userModalOpen: boolean;
  /** A focus session is running or paused. */
  focusing?: boolean;
}

/** Pure choice of the single pop-up to show now (unit-tested). */
export function nextPopup(c: PopupCandidates): Popup | null {
  if (c.userModalOpen) return null;
  for (const kind of POPUP_ORDER) {
    if (c.focusing && DEFERRED_DURING_FOCUS.includes(kind)) continue;
    if (kind === 'reward' || kind === 'achievement' || kind === 'celebration') {
      if (c[kind]) return { kind };
      continue;
    }
    const p = c.local.find((x) => x.kind === kind);
    if (p) return p;
  }
  return null;
}

export const popupKey = (p: Popup | null): string | null => (p ? ('id' in p ? `${p.kind}:${p.id}` : p.kind) : null);

/** Adds a pop-up unless one with the same id is already queued (no duplicates). */
export function enqueuePopup(queue: LocalPopup[], p: LocalPopup, max = MAX_LOCAL_POPUPS): LocalPopup[] {
  if (queue.some((x) => x.kind === p.kind && x.id === p.id)) return queue;
  return [...queue, p].slice(-max);
}

export function removePopup(queue: LocalPopup[], kind: PopupKind, id: string): LocalPopup[] {
  return queue.filter((x) => !(x.kind === kind && x.id === id));
}

/** Missions that became ready to claim since `before` (for the "mission complete" toast). */
export function newlyDoneMissions(before: Set<string>, list: { key: string; done: boolean; claimed: boolean }[]): string[] {
  return list.filter((m) => m.done && !m.claimed && !before.has(m.key)).map((m) => m.key);
}

/* ------------------------------ in-memory stores ------------------------------ */
function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (v: T) => {
      if (Object.is(v, value)) return;
      value = v;
      listeners.forEach((l) => l());
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

const local = store<LocalPopup[]>([]);
const userModals = store(0);
const hostVisible = store(false);
const queuedOnScreen = store(0);

export const pushPopup = (p: LocalPopup) => local.set(enqueuePopup(local.get(), p));
export const dismissPopup = (p: LocalPopup) => local.set(removePopup(local.get(), p.kind, p.id));
export const useLocalPopups = () => useSyncExternalStore(local.subscribe, local.get, local.get);

/** Called by every dialog the user opens; returns the cleanup for when it closes. */
export function trackUserModal(): () => void {
  userModals.set(userModals.get() + 1);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    userModals.set(Math.max(0, userModals.get() - 1));
  };
}
export const useUserModalOpen = () => useSyncExternalStore(userModals.subscribe, () => userModals.get() > 0, () => false);

/** Queued dialogs still on screen, including while their closing animation runs. */
export const markQueuedOnScreen = (delta: 1 | -1) => queuedOnScreen.set(Math.max(0, queuedOnScreen.get() + delta));
export const useQueuedOnScreen = () => useSyncExternalStore(queuedOnScreen.subscribe, () => queuedOnScreen.get() > 0, () => false);

/** Whether a queued pop-up is on screen (toasts wait for it). */
export const setPopupVisible = (v: boolean) => hostVisible.set(v);
export const usePopupVisible = () => useSyncExternalStore(hostVisible.subscribe, hostVisible.get, hostVisible.get);

/** Test helper. */
export function resetPopups(): void {
  local.set([]);
  userModals.set(0);
  hostVisible.set(false);
  queuedOnScreen.set(0);
}
