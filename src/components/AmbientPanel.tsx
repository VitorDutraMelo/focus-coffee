import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { IconPause, IconPlay } from '../art/icons';
import { SoundArt } from '../art/sounds';
import type { AmbientId } from '../domain/types';
import { useI18n } from '../i18n';
import { ambient, SOUND_IDS, useAmbient } from '../lib/ambient';
import { useGame } from '../store/GameProvider';

/** Applies the saved ambient preference to the engine once (without auto-playing). */
export function useAmbientPreference(): void {
  const { state } = useGame();
  useEffect(() => {
    ambient.select(state.settings.ambient, state.settings.ambientVolume);
    // Only on first mount: later changes go through the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const ALL: AmbientId[] = ['off', ...SOUND_IDS];

/** Ambient sound library: pick a sound, play/pause, and set its own volume. */
export function AmbientPanel({ compact = false }: { compact?: boolean }) {
  const { state, act } = useGame();
  const { t } = useI18n();
  const snap = useAmbient();
  const selected = snap.status === 'idle' ? state.settings.ambient : snap.id;
  const playing = snap.status === 'playing' || snap.status === 'loading';

  const choose = (id: AmbientId) => {
    act({ type: 'updateSettings', patch: { ambient: id } });
    if (id === 'off') ambient.stop();
    else void ambient.play(id);
  };

  return (
    <div>
      <ul className={`grid gap-2.5 ${compact ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-8'}`} role="radiogroup" aria-label={t('ambient.title')}>
        {ALL.map((id) => {
          const on = selected === id;
          return (
            <li key={id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choose(id)}
                className={`relative flex w-full flex-col items-center gap-1 rounded-2xl p-2 font-display text-xs font-medium transition active:scale-95 ${
                  on ? 'bg-blue-light ring-2 ring-blue' : 'bg-surface shadow-soft'
                }`}
              >
                <SoundArt id={id} size={44} />
                <span className="line-clamp-2 min-h-[2.4em] w-full text-center text-[11px] leading-tight sm:text-xs">{t(`ambient.sounds.${id}`)}</span>
                {on && id !== 'off' && snap.status === 'loading' && (
                  <motion.span className="absolute right-1.5 top-1.5 size-3 rounded-full border-2 border-blue border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} />
                )}
                {on && id !== 'off' && snap.status === 'playing' && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-green-dark" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={selected === 'off'}
          onClick={() => (playing ? ambient.pause() : snap.status === 'idle' ? void ambient.play(selected) : void ambient.resume())}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#3DA2FF] to-[#1A8CFF] text-white shadow-[var(--shadow-button-blue)] transition active:translate-y-[2px] disabled:opacity-40"
          aria-label={playing ? t('ambient.pause') : t('ambient.play')}
        >
          {playing ? <IconPause size={22} /> : <IconPlay size={22} />}
        </button>
        <label className="flex min-w-0 flex-1 items-center gap-3">
          <span className="shrink-0 font-display text-sm text-muted">{t('ambient.volume')}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(snap.volume * 100)}
            onChange={(e) => ambient.setVolume(Number(e.target.value) / 100)}
            onPointerUp={() => act({ type: 'updateSettings', patch: { ambientVolume: ambient.getSnapshot().volume } })}
            onKeyUp={() => act({ type: 'updateSettings', patch: { ambientVolume: ambient.getSnapshot().volume } })}
            className="h-2 w-full cursor-pointer accent-[#1A8CFF]"
            aria-label={t('ambient.volume')}
          />
          <span className="w-10 shrink-0 text-right font-display text-sm tabular">{Math.round(snap.volume * 100)}%</span>
        </label>
      </div>
      {snap.status === 'interrupted' && <p className="mt-2 text-sm text-muted">{t('ambient.interrupted')}</p>}
    </div>
  );
}
