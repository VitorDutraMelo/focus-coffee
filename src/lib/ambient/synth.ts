// Original ambient sound beds, synthesised on the device from scratch.
//
// Nothing here is a recording or sample: every sound is generated from seeded noise and
// oscillators by the code below, so there are no third-party audio licences involved
// (see CREDITS.md → "Ambient sounds"). Output is deterministic (same seed → same audio)
// and loops seamlessly, so playback is a single looping buffer — no JS timers, which keeps
// it cheap on battery and immune to background-tab timer throttling.

import type { AmbientId } from '../../domain/types';

export type SoundId = Exclude<AmbientId, 'off'>;
export const SOUND_IDS: SoundId[] = ['cafe', 'rain', 'fireplace', 'forest', 'ocean', 'lofi', 'white'];

export interface Rendered {
  sampleRate: number;
  left: Float32Array;
  right: Float32Array;
}

/* ------------------------------- primitives -------------------------------- */

/** mulberry32: tiny seeded PRNG so every device renders the exact same audio. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Kind = 'lowpass' | 'highpass' | 'bandpass';

/** RBJ biquad filter, processed in place. */
export function biquad(buf: Float32Array, sr: number, kind: Kind, freq: number, q = 0.707): Float32Array {
  const w = (2 * Math.PI * Math.min(freq, sr * 0.45)) / sr;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0: number, b1: number, b2: number;
  if (kind === 'lowpass') [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else if (kind === 'highpass') [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[i] = y;
  }
  return buf;
}

function white(n: number, r: () => number): Float32Array {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = r() * 2 - 1;
  return b;
}

/** Pink noise (Paul Kellet's economy filter). */
function pink(n: number, r: () => number): Float32Array {
  const b = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    b[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
  }
  return b;
}

function brown(n: number, r: () => number): Float32Array {
  const b = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = (last + 0.02 * (r() * 2 - 1)) / 1.02;
    b[i] = last * 3.5;
  }
  return b;
}

/** Smooth random control signal in [0,1] with roughly `rate` changes per second. */
function drift(n: number, sr: number, rate: number, r: () => number): Float32Array {
  const out = new Float32Array(n);
  const step = Math.max(1, Math.floor(sr / rate));
  let a = r();
  let b = r();
  for (let i = 0; i < n; i++) {
    const k = i % step;
    if (k === 0 && i > 0) {
      a = b;
      b = r();
    }
    const t = k / step;
    out[i] = a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * t));
  }
  return out;
}

function addTo(dst: Float32Array, src: Float32Array, gain = 1, at = 0): void {
  const end = Math.min(dst.length, at + src.length);
  for (let i = Math.max(0, at); i < end; i++) dst[i] += src[i - at] * gain;
}

/** Adds a mono event to a stereo pair with constant-power panning (-1..1). */
function addPanned(L: Float32Array, R: Float32Array, src: Float32Array, at: number, gain: number, pan: number): void {
  const a = ((pan + 1) * Math.PI) / 4;
  addTo(L, src, gain * Math.cos(a), at);
  addTo(R, src, gain * Math.sin(a), at);
}

function burst(sr: number, ms: number, r: () => number, kind: Kind, freq: number, q: number, decay = 5): Float32Array {
  const n = Math.max(8, Math.floor((sr * ms) / 1000));
  const b = white(n, r);
  for (let i = 0; i < n; i++) b[i] *= Math.exp((-decay * i) / n);
  return biquad(b, sr, kind, freq, q);
}

/** Struck-glass "clink": a few inharmonic partials with fast decay. */
function clink(sr: number, f: number, tau: number): Float32Array {
  const n = Math.floor(sr * tau * 5);
  const b = new Float32Array(n);
  const parts: [number, number][] = [[1, 1], [2.76, 0.5], [5.4, 0.25]];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let v = 0;
    for (const [m, a] of parts) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t / (tau / m));
    b[i] = v * Math.min(1, i / (sr * 0.001));
  }
  return b;
}

function chirp(sr: number, f0: number, f1: number, dur: number): Float32Array {
  const n = Math.floor(sr * dur);
  const b = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = f0 + (f1 - f0) * Math.sin((t * Math.PI) / 2);
    ph += (2 * Math.PI * f) / sr;
    b[i] = Math.sin(ph) * Math.sin(Math.PI * t) ** 2;
  }
  return b;
}

/* ------------------------------- looping ----------------------------------- */

/**
 * Turns a render of `loop + extra` samples into a seamless loop of `loop` samples.
 * 'crossfade' blends the overrun into the start (for noise beds); 'fold' just adds the
 * ringing tails back to the start (for rhythmic music, which must keep its downbeat).
 */
export function makeLoop(buf: Float32Array, loop: number, mode: 'crossfade' | 'fold'): Float32Array {
  const out = buf.slice(0, loop);
  const extra = Math.min(buf.length - loop, loop);
  for (let i = 0; i < extra; i++) {
    if (mode === 'fold') out[i] += buf[loop + i];
    else {
      const t = i / extra;
      out[i] = out[i] * Math.sin((t * Math.PI) / 2) + buf[loop + i] * Math.cos((t * Math.PI) / 2);
    }
  }
  return out;
}

function normalise(L: Float32Array, R: Float32Array, peak: number): void {
  let m = 1e-9;
  for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
  const g = peak / m;
  for (let i = 0; i < L.length; i++) {
    L[i] *= g;
    R[i] *= g;
  }
}

/* -------------------------------- recipes ---------------------------------- */

interface Ctx {
  sr: number;
  n: number; // samples to render (loop + extra)
  loop: number;
  r: () => number;
  L: Float32Array;
  R: Float32Array;
}

const recipes: Record<SoundId, { seconds: number; mode: 'crossfade' | 'fold'; level: number; make: (c: Ctx) => void }> = {
  white: {
    seconds: 12,
    mode: 'crossfade',
    level: 0.5,
    make: ({ sr, n, r, L, R }) => {
      addTo(L, biquad(white(n, r), sr, 'lowpass', 8000));
      addTo(R, biquad(white(n, r), sr, 'lowpass', 8000));
    },
  },
  rain: {
    seconds: 20,
    mode: 'crossfade',
    level: 0.6,
    make: ({ sr, n, loop, r, L, R }) => {
      for (const ch of [L, R]) {
        addTo(ch, biquad(biquad(pink(n, r), sr, 'highpass', 300), sr, 'lowpass', 6500), 0.9);
        addTo(ch, biquad(brown(n, r), sr, 'lowpass', 220), 0.5);
      }
      const drops = Math.floor((loop / sr) * 32);
      for (let i = 0; i < drops; i++) {
        const d = burst(sr, 6 + r() * 16, r, 'bandpass', 1400 + r() * 4200, 3 + r() * 4);
        addPanned(L, R, d, Math.floor(r() * loop), 0.15 + r() * 0.5, r() * 1.6 - 0.8);
      }
    },
  },
  ocean: {
    seconds: 24,
    mode: 'crossfade',
    level: 0.6,
    make: ({ sr, n, loop, r, L, R }) => {
      const waves = 3;
      for (const [ch, off] of [[L, 0], [R, 0.08]] as const) {
        const bed = brown(n, r);
        const p = pink(n, r);
        for (let i = 0; i < n; i++) bed[i] = bed[i] * 0.6 + p[i] * 0.4;
        biquad(bed, sr, 'lowpass', 1100);
        const foam = biquad(pink(n, r), sr, 'highpass', 2400);
        for (let i = 0; i < n; i++) {
          const ph = ((i / loop) * waves + off) % 1;
          // Slow rise, quicker crash and a long wash back.
          const swell = ph < 0.55 ? Math.sin((ph / 0.55) * (Math.PI / 2)) ** 2 : Math.exp(-(ph - 0.55) * 6);
          const env = 0.22 + 0.78 * swell;
          ch[i] += bed[i] * env + foam[i] * 0.22 * swell ** 3;
        }
      }
    },
  },
  fireplace: {
    seconds: 18,
    mode: 'crossfade',
    level: 0.65,
    make: ({ sr, n, loop, r, L, R }) => {
      const flicker = drift(n, sr, 1.5, r);
      for (const ch of [L, R]) {
        const roar = biquad(brown(n, r), sr, 'lowpass', 420);
        const hiss = biquad(pink(n, r), sr, 'highpass', 3200);
        for (let i = 0; i < n; i++) ch[i] += roar[i] * (0.55 + 0.35 * flicker[i]) + hiss[i] * 0.05;
      }
      const crackles = Math.floor((loop / sr) * 9);
      for (let i = 0; i < crackles; i++) {
        const c = burst(sr, 1 + r() * 4, r, 'bandpass', 2200 + r() * 3000, 1.2, 4);
        addPanned(L, R, c, Math.floor(r() * loop), 0.25 + r() * 0.6, r() - 0.5);
      }
      const pops = Math.floor((loop / sr) * 0.6);
      for (let i = 0; i < pops; i++) {
        const c = burst(sr, 12 + r() * 25, r, 'bandpass', 700 + r() * 900, 1.5, 6);
        addPanned(L, R, c, Math.floor(r() * loop), 0.9, r() - 0.5);
      }
    },
  },
  forest: {
    seconds: 24,
    mode: 'crossfade',
    level: 0.6,
    make: ({ sr, n, loop, r, L, R }) => {
      const gust = drift(n, sr, 0.25, r);
      for (const ch of [L, R]) {
        const wind = biquad(pink(n, r), sr, 'bandpass', 520, 0.6);
        const leaves = biquad(pink(n, r), sr, 'highpass', 2200);
        for (let i = 0; i < n; i++) ch[i] += wind[i] * (0.25 + 0.6 * gust[i]) + leaves[i] * 0.06 * gust[i];
      }
      let t = r() * sr;
      while (t < loop - sr) {
        const base = 2600 + r() * 2600;
        const notes = 2 + Math.floor(r() * 5);
        const pan = r() * 1.6 - 0.8;
        const gain = 0.08 + r() * 0.1;
        let at = t;
        for (let k = 0; k < notes; k++) {
          const dur = 0.05 + r() * 0.13;
          const up = r() > 0.5;
          addPanned(L, R, chirp(sr, base * (up ? 0.85 : 1.15), base * (up ? 1.2 : 0.8), dur), Math.floor(at), gain, pan);
          at += (dur + 0.03 + r() * 0.08) * sr;
        }
        t += (1.4 + r() * 3) * sr;
      }
    },
  },
  cafe: {
    seconds: 24,
    mode: 'crossfade',
    level: 0.6,
    make: ({ sr, n, loop, r, L, R }) => {
      // Distant chatter: formant-filtered noise "voices" with syllable-like envelopes.
      for (let v = 0; v < 6; v++) {
        const src = pink(n, r);
        const f1 = biquad(src.slice(), sr, 'bandpass', 380 + r() * 420, 2.2);
        const f2 = biquad(src, sr, 'bandpass', 1200 + r() * 900, 3);
        const syll = drift(n, sr, 4 + r() * 2, r);
        const phrase = drift(n, sr, 0.35, r);
        const pan = r() * 1.4 - 0.7;
        const voice = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const on = phrase[i] > 0.45 ? 1 : 0.15;
          voice[i] = (f1[i] + f2[i] * 0.5) * syll[i] ** 2 * on;
        }
        addPanned(L, R, voice, 0, 0.5, pan);
      }
      for (const ch of [L, R]) addTo(ch, biquad(brown(n, r), sr, 'lowpass', 180), 0.25);
      const clinks = Math.floor((loop / sr) * 0.5);
      for (let i = 0; i < clinks; i++) {
        addPanned(L, R, clink(sr, 1800 + r() * 1500, 0.06 + r() * 0.12), Math.floor(r() * (loop - sr)), 0.06 + r() * 0.08, r() * 1.4 - 0.7);
      }
      // One espresso-steam swell per loop.
      const steamLen = Math.floor(sr * 2.6);
      const steam = biquad(pink(steamLen, r), sr, 'highpass', 3000);
      for (let i = 0; i < steamLen; i++) steam[i] *= Math.sin((Math.PI * i) / steamLen) ** 2;
      addPanned(L, R, steam, Math.floor(loop * 0.55), 0.12, 0.5);
    },
  },
  lofi: {
    // 8 bars at 88 BPM: 8 × 4 × 60 / 88 s. Loops on the bar.
    seconds: (8 * 4 * 60) / 88,
    mode: 'fold',
    level: 0.7,
    make: ({ sr, loop, r, L, R }) => {
      const beat = loop / 32;
      const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
      const chords = [
        [53, 57, 60, 64, 67], // Fmaj9
        [52, 55, 59, 62], // Em7
        [50, 53, 57, 60, 64], // Dm9
        [48, 52, 55, 59], // Cmaj7
      ];
      const roots = [41, 40, 38, 36];
      const keys = (f: number, dur: number) => {
        const nS = Math.floor(sr * dur);
        const b = new Float32Array(nS);
        for (let i = 0; i < nS; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.008) * Math.exp(-t / 1.4);
          const trem = 1 - 0.15 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 4.2 * t));
          b[i] = (Math.sin(2 * Math.PI * f * t) + 0.28 * Math.sin(4 * Math.PI * f * t) + 0.08 * Math.sin(6 * Math.PI * f * t)) * env * trem;
        }
        return b;
      };
      for (let bar = 0; bar < 8; bar++) {
        const c = bar % 4;
        const t0 = bar * 4 * beat;
        chords[c].forEach((m, k) => {
          const strum = k * 0.012 * sr;
          addPanned(L, R, keys(midi(m), 3.2), Math.floor(t0 + strum), 0.11, (k / chords[c].length) * 0.6 - 0.3);
          addPanned(L, R, keys(midi(m), 1.4), Math.floor(t0 + 2.5 * beat + strum), 0.05, 0.3 - (k / chords[c].length) * 0.6);
        });
        // Bass on 1 and 3.
        for (const b of [0, 2]) {
          const nS = Math.floor(beat * 1.8);
          const s = new Float32Array(nS);
          const f = midi(roots[c]);
          for (let i = 0; i < nS; i++) {
            const t = i / sr;
            s[i] = Math.tanh(1.6 * Math.sin(2 * Math.PI * f * t)) * Math.min(1, t / 0.01) * Math.exp(-t / 0.9);
          }
          addPanned(L, R, s, Math.floor(t0 + b * beat), 0.28, 0);
        }
        // Drums.
        for (let b = 0; b < 4; b++) {
          const at = t0 + b * beat;
          if (b === 0 || b === 2 || (b === 1 && bar % 2 === 1)) {
            const off = b === 1 ? beat * 0.5 : 0;
            const nS = Math.floor(sr * 0.35);
            const k = new Float32Array(nS);
            let ph = 0;
            for (let i = 0; i < nS; i++) {
              const t = i / sr;
              ph += (2 * Math.PI * (45 + 80 * Math.exp(-t * 30))) / sr;
              k[i] = Math.sin(ph) * Math.exp(-t * 9);
            }
            addPanned(L, R, k, Math.floor(at + off), 0.5, 0);
          }
          if (b === 1 || b === 3) {
            const sn = burst(sr, 160, r, 'bandpass', 1900, 0.8, 7);
            addPanned(L, R, sn, Math.floor(at), 0.35, 0.05);
          }
          for (const half of [0, 1]) {
            const swing = half ? beat * 0.58 : 0;
            const hh = burst(sr, 35, r, 'highpass', 7000, 0.7, 6);
            addPanned(L, R, hh, Math.floor(at + swing), (half ? 0.1 : 0.14) * (0.7 + r() * 0.3), 0.25);
          }
        }
        // A few soft pentatonic plucks.
        const penta = [77, 79, 81, 84, 86];
        for (let h = 0; h < 4; h++) {
          if (r() < 0.45) {
            const m = penta[Math.floor(r() * penta.length)];
            addPanned(L, R, keys(midi(m), 1.2), Math.floor(t0 + h * beat + (r() < 0.5 ? beat / 2 : 0)), 0.045, r() * 0.8 - 0.4);
          }
        }
      }
      // Vinyl hiss and crackle.
      const hiss = biquad(pink(L.length, r), sr, 'bandpass', 3500, 0.5);
      addTo(L, hiss, 0.012);
      addTo(R, hiss, 0.012);
      const pops = Math.floor((loop / sr) * 3);
      for (let i = 0; i < pops; i++) addPanned(L, R, burst(sr, 2, r, 'highpass', 2000, 0.7), Math.floor(r() * loop), 0.05 + r() * 0.08, r() - 0.5);
      // Warm, slightly dark master.
      biquad(L, sr, 'lowpass', 5200);
      biquad(R, sr, 'lowpass', 5200);
    },
  },
};

const SEEDS: Record<SoundId, number> = { white: 11, rain: 23, ocean: 37, fireplace: 41, forest: 53, cafe: 67, lofi: 88 };

/** Renders a seamless stereo loop for `id`. Pure and deterministic. */
export function renderAmbient(id: SoundId, sampleRate = 32000): Rendered {
  const recipe = recipes[id];
  const loop = Math.round(recipe.seconds * sampleRate);
  const extra = Math.round(sampleRate * (recipe.mode === 'fold' ? 3.5 : 2));
  const c: Ctx = { sr: sampleRate, n: loop + extra, loop, r: rng(SEEDS[id]), L: new Float32Array(loop + extra), R: new Float32Array(loop + extra) };
  recipe.make(c);
  const left = makeLoop(c.L, loop, recipe.mode);
  const right = makeLoop(c.R, loop, recipe.mode);
  normalise(left, right, recipe.level);
  return { sampleRate, left, right };
}
