// Synthesised chime (Web Audio) — no audio files, no licensing concerns.
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    return ctx;
  } catch {
    return null;
  }
}

/** Call from a user gesture (e.g. pressing Start) so iOS allows audio later. */
export function unlockAudio(): void {
  const c = getCtx();
  if (c && c.state === 'suspended') void c.resume().catch(() => undefined);
}

/** Completion sounds (all synthesised): note sequences and waveform. */
export const CHIME_NOTES: Record<string, { notes: number[]; type: OscillatorType; gap: number }> = {
  bell: { notes: [659.25, 783.99, 1046.5, 1318.5], type: 'sine', gap: 0.16 },
  soft: { notes: [523.25, 659.25, 783.99], type: 'triangle', gap: 0.24 },
  bright: { notes: [880, 1174.66, 1318.5, 1760], type: 'sine', gap: 0.1 },
  coin: { notes: [1318.5, 1760], type: 'sine', gap: 0.16 },
  // V1.2.1: end of a break (gentle, descending) and achievements (short rising fanfare).
  breakEnd: { notes: [783.99, 659.25, 523.25], type: 'triangle', gap: 0.22 },
  achievement: { notes: [523.25, 659.25, 783.99, 1046.5, 1318.5], type: 'sine', gap: 0.09 },
  // Session start (two soft notes) and café evolution (a longer, warmer arpeggio).
  start: { notes: [587.33, 880], type: 'triangle', gap: 0.12 },
  evolution: { notes: [392, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], type: 'triangle', gap: 0.11 },
};

export type ChimeKind = 'complete' | 'coin' | 'bell' | 'soft' | 'bright' | 'breakEnd' | 'achievement' | 'start' | 'evolution';

export function playChime(kind: ChimeKind = 'complete'): void {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') void c.resume().catch(() => undefined);
  const spec = CHIME_NOTES[kind === 'complete' ? 'bell' : kind];
  const notes = spec.notes;
  const start = c.currentTime + 0.02;
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = spec.type;
    osc.frequency.value = freq;
    const t = start + i * spec.gap;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 1);
  });
}
