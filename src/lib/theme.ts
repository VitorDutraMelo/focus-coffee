import { useEffect, useSyncExternalStore } from 'react';
import type { ThemePref } from '../domain/types';

const query = '(prefers-color-scheme: dark)';

function subscribe(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
  const mq = window.matchMedia(query);
  mq.addEventListener?.('change', cb);
  return () => mq.removeEventListener?.('change', cb);
}

function systemDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches;
}

/** Resolves the user's theme preference to light/dark (following the OS for 'system'). */
export function resolveTheme(pref: ThemePref, osDark: boolean): 'light' | 'dark' {
  if (pref === 'system') return osDark ? 'dark' : 'light';
  return pref;
}

/** Applies the theme to <html> (class + browser UI colour) and returns the resolved value. */
export function useApplyTheme(pref: ThemePref): 'light' | 'dark' {
  const osDark = useSyncExternalStore(subscribe, systemDark, () => false);
  const theme = resolveTheme(pref, osDark);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1b1720' : '#1a8cff');
  }, [theme]);
  return theme;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
