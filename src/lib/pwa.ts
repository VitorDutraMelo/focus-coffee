import { useEffect, useState } from 'react';
import { isNative } from './platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

export function useInstallPrompt(): (() => Promise<void>) | null {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (!deferred) return null;
  return async () => {
    const d = deferred;
    if (!d) return;
    await d.prompt();
    await d.userChoice.catch(() => undefined);
    deferred = null;
    listeners.forEach((l) => l());
  };
}

/** Registers the service worker; calls onUpdate when a new version is waiting. */
export function registerServiceWorker(onUpdate: (apply: () => void) => void): void {
  // The Android app ships every file inside the APK: no service worker there.
  if (!('serviceWorker' in navigator) || import.meta.env.DEV || isNative()) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      // Reload only when the user accepted an update. The first install also fires
      // controllerchange (clients.claim) and must not reload a page mid-onboarding.
      let updateAccepted = false;
      const offer = (w: ServiceWorker) =>
        onUpdate(() => {
          updateAccepted = true;
          w.postMessage({ type: 'SKIP_WAITING' });
        });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading || !updateAccepted) return;
        reloading = true;
        window.location.reload();
      });
      // Check for updates when the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => undefined);
      });
    } catch {
      /* offline support is progressive enhancement */
    }
  });
}
