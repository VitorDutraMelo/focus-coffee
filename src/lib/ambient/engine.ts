// Ambient sound player: one looping AudioBuffer per sound, a master gain for the
// ambient volume (independent from the effects chime), fades on start/stop, and
// recovery from audio interruptions (phone calls, other apps taking audio focus,
// the app going to the background on Android/iOS).

import type { AmbientId } from '../../domain/types';
import { renderAmbient, type Rendered, type SoundId } from './synth';

export type AmbientStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'interrupted';

export interface AmbientSnapshot {
  id: AmbientId;
  status: AmbientStatus;
  volume: number;
}

interface Deps {
  createContext: () => AudioContext | null;
  render: (id: SoundId) => Promise<Rendered>;
}

/** Renders in a Web Worker when available, otherwise on the main thread. */
function renderInWorker(id: SoundId): Promise<Rendered> {
  if (typeof Worker === 'undefined') return Promise.resolve(renderAmbient(id));
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(renderAmbient(id));
      return;
    }
    worker.onmessage = (e: MessageEvent<Rendered>) => {
      resolve(e.data);
      worker.terminate();
    };
    worker.onerror = () => {
      worker.terminate();
      resolve(renderAmbient(id));
    };
    worker.postMessage({ id, sampleRate: 32000 });
  });
}

const defaultDeps: Deps = {
  createContext: () => {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      return AC ? new AC({ latencyHint: 'playback' }) : null;
    } catch {
      return null;
    }
  },
  render: renderInWorker,
};

const FADE = 0.6;

export class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffers = new Map<SoundId, AudioBuffer>();
  private listeners = new Set<() => void>();
  private snap: AmbientSnapshot = { id: 'off', status: 'idle', volume: 0.6 };
  /** True while the user wants sound: used to resume after an interruption. */
  private wanted = false;
  private deps: Deps;

  constructor(deps: Partial<Deps> = {}) {
    this.deps = { ...defaultDeps, ...deps };
    if (typeof document !== 'undefined') {
      const recover = () => {
        if (document.visibilityState === 'visible') void this.recover();
      };
      document.addEventListener('visibilitychange', recover);
      window.addEventListener('focus', recover);
      window.addEventListener('pageshow', recover);
    }
  }

  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  getSnapshot = (): AmbientSnapshot => this.snap;

  private set(patch: Partial<AmbientSnapshot>): void {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((l) => l());
    this.updateMediaSession();
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const ctx = this.deps.createContext();
    if (!ctx) return null;
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    ctx.onstatechange = () => {
      const s = ctx.state as string;
      if ((s === 'suspended' || s === 'interrupted') && this.wanted && this.snap.status === 'playing') this.set({ status: 'interrupted' });
      if (s === 'running' && this.wanted && this.snap.status === 'interrupted') this.set({ status: 'playing' });
    };
    return ctx;
  }

  private async bufferFor(id: SoundId, ctx: AudioContext): Promise<AudioBuffer> {
    const cached = this.buffers.get(id);
    if (cached) return cached;
    const out = await this.deps.render(id);
    const buf = ctx.createBuffer(2, out.left.length, out.sampleRate);
    buf.copyToChannel(out.left as Float32Array<ArrayBuffer>, 0);
    buf.copyToChannel(out.right as Float32Array<ArrayBuffer>, 1);
    this.buffers.set(id, buf);
    return buf;
  }

  setVolume(volume: number): void {
    const v = Math.min(1, Math.max(0, volume));
    this.set({ volume: v });
    if (this.master && this.ctx && this.snap.status === 'playing') {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  /** Starts (or switches to) a sound. Must be called from a user gesture the first time. */
  async play(id: AmbientId): Promise<void> {
    if (id === 'off') {
      this.stop();
      this.set({ id: 'off' });
      return;
    }
    this.wanted = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) {
      this.set({ id, status: 'idle' });
      return;
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
    if (this.source && this.snap.id === id && this.snap.status !== 'paused') return;
    this.set({ id, status: this.buffers.has(id) ? this.snap.status : 'loading' });
    const buf = await this.bufferFor(id, ctx);
    if (!this.wanted || this.snap.id !== id) return; // user changed their mind meanwhile
    this.disconnectSource(0.25);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
    src.connect(fade).connect(this.master);
    src.start();
    this.source = src;
    (src as AudioBufferSourceNode & { fade?: GainNode }).fade = fade;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(this.snap.volume, ctx.currentTime, 0.05);
    this.set({ status: ctx.state === 'running' || ctx.state === 'suspended' ? 'playing' : 'interrupted' });
  }

  pause(): void {
    this.wanted = false;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    const ctx = this.ctx;
    window.setTimeout(() => {
      if (!this.wanted && ctx && ctx.state === 'running') void ctx.suspend().catch(() => undefined);
    }, 500);
    if (this.snap.id !== 'off') this.set({ status: 'paused' });
  }

  async resume(): Promise<void> {
    if (this.snap.id === 'off') return;
    this.wanted = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    await ctx.resume().catch(() => undefined);
    if (!this.source) return this.play(this.snap.id);
    this.master.gain.setTargetAtTime(this.snap.volume, ctx.currentTime, 0.12);
    this.set({ status: 'playing' });
  }

  toggle(): Promise<void> | void {
    return this.snap.status === 'playing' || this.snap.status === 'loading' ? this.pause() : this.resume();
  }

  stop(): void {
    this.wanted = false;
    this.disconnectSource(FADE);
    this.set({ status: 'idle' });
  }

  /** Select a sound without starting it (restores the saved preference). */
  select(id: AmbientId, volume: number): void {
    if (this.snap.status === 'idle') this.set({ id, volume: Math.min(1, Math.max(0, volume)) });
  }

  private disconnectSource(seconds: number): void {
    const src = this.source as (AudioBufferSourceNode & { fade?: GainNode }) | null;
    this.source = null;
    if (!src || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      src.fade?.gain.cancelScheduledValues(now);
      src.fade?.gain.setTargetAtTime(0, now, seconds / 4);
      src.stop(now + seconds);
    } catch {
      /* already stopped */
    }
  }

  private async recover(): Promise<void> {
    if (!this.wanted || !this.ctx) return;
    if (this.ctx.state !== 'running') {
      await this.ctx.resume().catch(() => undefined);
    }
    if (this.ctx.state === 'running' && this.snap.status === 'interrupted') this.set({ status: 'playing' });
  }

  private updateMediaSession(): void {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
    if (!ms) return;
    try {
      if (this.snap.status === 'idle') {
        ms.playbackState = 'none';
        return;
      }
      ms.playbackState = this.snap.status === 'playing' ? 'playing' : 'paused';
      ms.setActionHandler('play', () => void this.resume());
      ms.setActionHandler('pause', () => this.pause());
      ms.setActionHandler('stop', () => this.stop());
    } catch {
      /* Media Session is optional */
    }
  }
}

export const ambient = new AmbientEngine();
