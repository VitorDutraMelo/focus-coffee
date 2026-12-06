import { isNative } from './platform';

export type NotifyPermission = 'granted' | 'denied' | 'default' | 'unsupported';

// In the Android app, permission comes from the local-notifications plugin (Android 13+
// asks the user only when they turn notifications on or start a timer with them enabled).
interface Bridge {
  check: () => Promise<boolean>;
  request: () => Promise<boolean>;
}
let bridge: Bridge | null = null;
let nativeGranted = false;

export function setNativePermissionBridge(b: Bridge): void {
  bridge = b;
  void b.check().then((g) => (nativeGranted = g));
}

export function notificationPermission(): NotifyPermission {
  if (isNative()) return nativeGranted ? 'granted' : 'default';
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotifyPermission> {
  if (isNative() && bridge) {
    nativeGranted = await bridge.request();
    return nativeGranted ? 'granted' : 'denied';
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/** Web only: in the Android app, timer alerts are scheduled as local notifications instead. */
export async function showNotification(title: string, body: string, opts: { test?: boolean } = {}): Promise<void> {
  if (isNative() || notificationPermission() !== 'granted') return;
  // One tag: a new timer alert replaces the previous one instead of piling up.
  const options: NotificationOptions = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: opts.test ? 'focus-coffee-test' : 'focus-coffee-timer' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  } catch {
    /* notifications are best effort */
  }
}
