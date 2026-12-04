import { useSyncExternalStore } from 'react';
import { ambient, type AmbientSnapshot } from './engine';

export { ambient } from './engine';
export type { AmbientSnapshot, AmbientStatus } from './engine';
export { SOUND_IDS, type SoundId } from './synth';

export function useAmbient(): AmbientSnapshot {
  return useSyncExternalStore(ambient.subscribe, ambient.getSnapshot, ambient.getSnapshot);
}
