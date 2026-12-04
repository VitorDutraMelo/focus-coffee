import v1Backup from '../test/fixtures/backup-v1.json?raw';
import { sanitizeSettings } from '../domain/game';
import { parseBackup } from '../storage/backup';
import { CURRENT_SCHEMA_VERSION, migrate, normalizeState } from '../storage/migrations';
import { onboarded } from '../test/helpers';
import { makeLoop, renderAmbient, rng, SOUND_IDS } from './ambient/synth';
import { AmbientEngine } from './ambient/engine';
import { dayPhaseAt } from './dayPhase';
import { resolveTheme } from './theme';

describe('schema v2: theme and ambient preferences', () => {
  it('migrates a V1.0 backup and keeps every bit of progress', () => {
    const s = parseBackup(v1Backup);
    expect(s.settings).toMatchObject({ locale: 'pt-BR', sound: true, theme: 'system', ambient: 'off', ambientVolume: 0.6 });
    expect(s.wallet).toEqual({ balance: 155, totalEarned: 955, totalSpent: 800 });
    expect(s.xp).toBe(410);
    expect(s.cafe.owned).toContain('chair-armchair');
    expect(s.cafe.equipped.chairs).toBe('chair-armchair');
    expect(s.sessions).toHaveLength(3);
    expect(s.tasks[0].title).toBe('Estudar para a prova');
    expect(s.achievements.firstCoffee).toBe(1764590000000);
  });

  it('v1 → v2 migration only adds fields', () => {
    const raw = JSON.parse(v1Backup).state;
    const out = migrate(raw, 1, undefined, 2);
    expect(out.settings).toMatchObject({ ...raw.settings, theme: 'system', ambient: 'off', ambientVolume: 0.6 });
    expect(out.wallet).toEqual(raw.wallet);
    expect(CURRENT_SCHEMA_VERSION).toBeGreaterThanOrEqual(2);
  });

  it('sanitises invalid settings values', () => {
    const base = onboarded().settings;
    expect(sanitizeSettings({ ...base, theme: 'neon' as never, ambient: 'disco' as never, ambientVolume: 7 })).toMatchObject({ theme: 'system', ambient: 'off', ambientVolume: 1 });
    expect(sanitizeSettings({ ...base, ambientVolume: Number.NaN }).ambientVolume).toBe(0.6);
    expect(normalizeState({ ...onboarded(), settings: { locale: 'en-GB', sound: false, notifications: false } } as never).settings.theme).toBe('system');
  });
});

describe('theme and time of day', () => {
  it('resolves the theme preference', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });

  it('maps local hours to café lighting phases', () => {
    const at = (h: number) => dayPhaseAt(new Date(2026, 11, 4, h, 30).getTime());
    expect([at(5), at(6), at(11), at(12), at(16), at(17), at(19), at(20), at(23)]).toEqual([
      'night', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night',
    ]);
  });
});

describe('ambient sound synthesis', () => {
  it('is deterministic for a seed', () => {
    const a = rng(5), b = rng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('crossfade and fold loops keep the loop length and fold tails back', () => {
    const buf = new Float32Array([1, 1, 1, 1, 9, 9]);
    expect(Array.from(makeLoop(buf, 4, 'fold'))).toEqual([10, 10, 1, 1]);
    const x = makeLoop(buf, 4, 'crossfade');
    expect(x).toHaveLength(4);
    expect(x[0]).toBeCloseTo(9); // starts on the overrun so the seam is continuous
  });

  it.each(SOUND_IDS)('renders a clean, audible, seamless %s loop', (id) => {
    const r = renderAmbient(id, 8000);
    expect(r.left.length).toBe(r.right.length);
    expect(r.left.length / r.sampleRate).toBeGreaterThan(10);
    let peak = 0, sum = 0;
    for (let i = 0; i < r.left.length; i++) {
      expect(Number.isFinite(r.left[i]) && Number.isFinite(r.right[i])).toBe(true);
      peak = Math.max(peak, Math.abs(r.left[i]), Math.abs(r.right[i]));
      sum += r.left[i] * r.left[i];
    }
    expect(peak).toBeLessThanOrEqual(0.71);
    expect(Math.sqrt(sum / r.left.length)).toBeGreaterThan(0.01);
  }, 30_000);
});

/* --------------------------- engine with a fake AudioContext --------------------------- */
class FakeParam {
  value = 0;
  setValueAtTime(v: number) { this.value = v; }
  linearRampToValueAtTime(v: number) { this.value = v; }
  setTargetAtTime(v: number) { this.value = v; }
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  connect(n: unknown) { return n; }
}
class FakeSource extends FakeNode {
  buffer: unknown = null;
  loop = false;
  started = false;
  stopped = false;
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
class FakeCtx {
  state: AudioContextState | 'interrupted' = 'running';
  currentTime = 0;
  destination = {};
  onstatechange: (() => void) | null = null;
  sources: FakeSource[] = [];
  createGain() { return new FakeNode(); }
  createBufferSource() { const s = new FakeSource(); this.sources.push(s); return s; }
  createBuffer(_c: number, n: number) { return { length: n, copyToChannel() {} }; }
  async resume() { this.state = 'running'; this.onstatechange?.(); }
  async suspend() { this.state = 'suspended'; }
}

function engine() {
  const ctx = new FakeCtx();
  const e = new AmbientEngine({
    createContext: () => ctx as unknown as AudioContext,
    render: async () => ({ sampleRate: 8000, left: new Float32Array(10), right: new Float32Array(10) }),
  });
  return { e, ctx };
}

describe('ambient engine', () => {
  it('plays, switches, pauses and resumes a looping sound', async () => {
    const { e, ctx } = engine();
    await e.play('rain');
    expect(e.getSnapshot()).toMatchObject({ id: 'rain', status: 'playing' });
    expect(ctx.sources[0].loop).toBe(true);
    await e.play('ocean');
    expect(e.getSnapshot().id).toBe('ocean');
    expect(ctx.sources[0].stopped).toBe(true);
    e.pause();
    expect(e.getSnapshot().status).toBe('paused');
    await e.resume();
    expect(e.getSnapshot().status).toBe('playing');
  });

  it('keeps an independent, clamped volume', async () => {
    const { e } = engine();
    e.setVolume(1.7);
    expect(e.getSnapshot().volume).toBe(1);
    e.setVolume(-1);
    expect(e.getSnapshot().volume).toBe(0);
  });

  it('flags audio interruptions and recovers when the app returns', async () => {
    const { e, ctx } = engine();
    await e.play('cafe');
    ctx.state = 'interrupted';
    ctx.onstatechange?.();
    expect(e.getSnapshot().status).toBe('interrupted');
    await ctx.resume();
    expect(e.getSnapshot().status).toBe('playing');
  });

  it("'off' stops playback and restores a saved preference without auto-playing", async () => {
    const { e, ctx } = engine();
    e.select('forest', 0.3);
    expect(e.getSnapshot()).toMatchObject({ id: 'forest', status: 'idle', volume: 0.3 });
    expect(ctx.sources).toHaveLength(0);
    await e.play('forest');
    await e.play('off');
    expect(e.getSnapshot()).toMatchObject({ id: 'off', status: 'idle' });
  });
});
