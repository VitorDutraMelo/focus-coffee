// Sound and vibration for in-app events (V1.2.1). One place decides what plays, so every
// event respects the user's toggles and the phone's silent / vibrate / Do Not Disturb mode.
import type { ChimeId } from '../domain/timerModes';
import { lastDeviceStatus, vibrate, type Ringer } from './device';
import { playChime, type ChimeKind } from './sound';

export type FeedbackEvent = 'start' | 'focusDone' | 'breakDone' | 'reward' | 'achievement' | 'celebration' | 'evolution' | 'test';

export interface FeedbackInput {
  event: FeedbackEvent;
  /** Settings → Sounds. */
  sound: boolean;
  /** Settings → Vibration. */
  vibrate: boolean;
  /** Completion sound picked by the user (used for the end of a focus session). */
  chime: ChimeId;
  ringer: Ringer;
  dnd: boolean;
  /** The timer ended a while ago (the app was closed or in the background): the system
   *  notification already told the user, so nothing plays late. */
  late?: boolean;
}

export interface FeedbackPlan {
  sound: ChimeKind | null;
  vibration: number[] | null;
}

export const VIBRATION: Record<FeedbackEvent, number[]> = {
  start: [20],
  focusDone: [120, 80, 120],
  breakDone: [60, 60, 60],
  reward: [40],
  achievement: [30, 50, 30, 50, 60],
  celebration: [30, 50, 60],
  evolution: [40, 60, 40, 60, 90],
  test: [80],
};

const SOUND: Record<FeedbackEvent, (chime: ChimeId) => ChimeKind> = {
  start: () => 'start',
  focusDone: (c) => c,
  breakDone: () => 'breakEnd',
  reward: () => 'coin',
  achievement: () => 'achievement',
  celebration: () => 'achievement',
  evolution: () => 'evolution',
  test: (c) => c,
};

/** Pure decision (unit-tested). */
export function decideFeedback(i: FeedbackInput): FeedbackPlan {
  const none: FeedbackPlan = { sound: null, vibration: null };
  if (i.late && (i.event === 'focusDone' || i.event === 'breakDone')) return none;
  if (i.ringer === 'silent' || i.dnd) return none;
  const sound = i.sound && i.ringer !== 'vibrate' ? SOUND[i.event](i.chime) : null;
  const vibration = i.vibrate ? VIBRATION[i.event] : null;
  return { sound, vibration };
}

/** Plays an event's sound and vibration according to settings and the device mode. */
export function feedback(event: FeedbackEvent, prefs: { sound: boolean; vibrate: boolean; chime: ChimeId }, late = false): FeedbackPlan {
  const st = lastDeviceStatus();
  const plan = decideFeedback({ event, ...prefs, ringer: st.ringer, dnd: st.dnd, late });
  if (plan.sound) playChime(plan.sound);
  if (plan.vibration) vibrate(plan.vibration);
  return plan;
}
