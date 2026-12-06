// Android integration (Capacitor). Loaded only inside the native app.
import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { handleBack } from '../lib/backStack';
import { registerFileSaver } from '../lib/fileExport';
import { setNativePermissionBridge } from '../lib/notify';
import { parseHash, navigate } from '../lib/router';
import { invalidateNotificationPlan, nativePermission, requestNativePermission } from './notifications';

let active = true;
const activeListeners = new Set<(a: boolean) => void>();
export const isAppActive = () => active;
export function onAppActive(fn: (a: boolean) => void): () => void {
  activeListeners.add(fn);
  return () => activeListeners.delete(fn);
}

export async function initNative(): Promise<void> {
  // Backups: write to the app cache, then open the system share sheet (Drive, Files, e-mail…).
  registerFileSaver(async (name, text) => {
    const res = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [res.uri], dialogTitle: name });
    return 'shared';
  });

  setNativePermissionBridge({ check: nativePermission, request: requestNativePermission });

  await App.addListener('backButton', () => {
    if (handleBack()) return;
    const { route } = parseHash(window.location.hash);
    if (route === 'home') void App.minimizeApp();
    else if (window.history.length > 1) window.history.back();
    else navigate('home');
  });

  const setActive = (isActive: boolean) => {
    if (isActive === active) return;
    active = isActive;
    // Back in the foreground: rebuild the plan even if it looks unchanged (Android may
    // have dropped alarms, e.g. after the user changed permissions or battery settings).
    if (isActive) invalidateNotificationPlan();
    activeListeners.forEach((l) => l(isActive));
  };
  await App.addListener('appStateChange', ({ isActive }) => setActive(isActive));
  // The page's visibility changes slightly earlier than the app state when leaving the app,
  // which gives the timer alert more time to be scheduled before Android pauses the WebView.
  document.addEventListener('visibilitychange', () => setActive(document.visibilityState === 'visible'));
}

export function hideSplash(): void {
  void SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => undefined);
}

/** Light icons on the blue headers and in dark mode, dark icons on cream screens. */
export function setBarsForSurface(darkSurface: boolean): void {
  void SystemBars.setStyle({ style: darkSurface ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
}

export { exactAlarmStatus, lastSyncResult, openExactAlarmSettings, scheduleTestNotification, syncNotifications } from './notifications';
