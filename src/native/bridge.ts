// Connects the React app to the Android shell. On the web this does nothing and the
// Capacitor plugins are never loaded (they live in a separate chunk).
import { useEffect, useState } from 'react';
import type { GameState } from '../domain/types';
import { isNative } from '../lib/platform';

type NativeModule = typeof import('./index');
const native: Promise<NativeModule> | null = isNative()
  ? import('./index').then(async (m) => {
      await m.initNative();
      return m;
    })
  : null;

export function useNativeBridge(state: GameState, theme: 'light' | 'dark', blueTop: boolean): void {
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!native) return;
    let off = () => {};
    void native.then((m) => {
      m.hideSplash();
      off = m.onAppActive(setActive);
    });
    return () => off();
  }, []);

  useEffect(() => {
    void native?.then((m) => m.setBarsForSurface(theme === 'dark' || blueTop));
  }, [theme, blueTop]);

  useEffect(() => {
    void native?.then((m) => m.syncNotifications(state, active));
  }, [state, active]);
}
