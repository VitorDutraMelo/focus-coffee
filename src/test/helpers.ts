import { createInitialState, reduce, type Action } from '../domain/game';
import type { GameState } from '../domain/types';

export const T0 = new Date(2026, 11, 1, 9, 0, 0).getTime();
export const MIN = 60_000;

export function onboarded(now = T0): GameState {
  return reduce(createInitialState('en-GB', now), { type: 'onboard', name: 'Ana', cafeName: 'Bean There', characterId: 'mia', locale: 'en-GB', now }).state;
}

/** Applies actions in order and returns the final state (throws on unexpected errors). */
export function run(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce((s, a) => reduce(s, a).state, state);
}

/** Runs a full focus session of `minutes` starting at `start`. */
export function focusSession(state: GameState, id: string, minutes: number, start: number, taskId: string | null = null): GameState {
  return run(state, { type: 'startTimer', id, kind: 'focus', minutes, taskId, now: start }, { type: 'tick', now: start + minutes * MIN });
}
