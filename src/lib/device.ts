// Device adapter (V1.2.1): ringer/silent mode, Do Not Disturb, notification permission and
// vibration. Android uses the app's own FocusDevice plugin; the web uses what browsers offer.
// A future iOS app only needs a plugin with the same name and methods.
import { registerPlugin } from '@capacitor/core';
import { isNative } from './platform';
import { isOfficialUrl } from '../update/official';

export type Ringer = 'normal' | 'vibrate' | 'silent' | 'unknown';

export interface DeviceStatus {
  ringer: Ringer;
  /** Do Not Disturb is on (any filter stricter than "all"). */
  dnd: boolean;
  /** null when the platform can't tell (web). */
  notificationsEnabled: boolean | null;
  /** Android "restricted" battery usage: scheduled alerts may not arrive. */
  backgroundRestricted: boolean;
}

interface FocusDevicePlugin {
  getStatus(): Promise<Omit<DeviceStatus, 'ringer'> & { ringer: Exclude<Ringer, 'unknown'> }>;
  vibrate(o: { pattern: number[] }): Promise<void>;
  openNotificationSettings(): Promise<void>;
  openAppSettings(): Promise<void>;
  openUrl(o: { url: string }): Promise<void>;
}

const FocusDevice = registerPlugin<FocusDevicePlugin>('FocusDevice');

const WEB_STATUS: DeviceStatus = { ringer: 'unknown', dnd: false, notificationsEnabled: null, backgroundRestricted: false };
let cached: DeviceStatus = WEB_STATUS;
let cachedAt = 0;

/** Current device status (cached for a few seconds: it is read on every sound). */
export async function deviceStatus(maxAgeMs = 5000): Promise<DeviceStatus> {
  if (!isNative()) return WEB_STATUS;
  if (Date.now() - cachedAt < maxAgeMs) return cached;
  try {
    cached = await FocusDevice.getStatus();
  } catch {
    cached = WEB_STATUS;
  }
  cachedAt = Date.now();
  return cached;
}

/** Last known status without waiting (used to decide synchronously; refreshed in the background). */
export function lastDeviceStatus(): DeviceStatus {
  if (isNative()) void deviceStatus();
  return cached;
}

export function vibrate(pattern: number[]): void {
  if (isNative()) {
    void FocusDevice.vibrate({ pattern }).catch(() => undefined);
    return;
  }
  try {
    // Browsers only allow vibration after the user has interacted with the page.
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (activation && !activation.hasBeenActive) return;
    if (!('ontouchstart' in window)) return;
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}

export async function openNotificationSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await FocusDevice.openNotificationSettings();
    return true;
  } catch {
    try {
      await FocusDevice.openAppSettings();
      return true;
    } catch {
      return false;
    }
  }
}

export async function openAppSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await FocusDevice.openAppSettings();
    return true;
  } catch {
    return false;
  }
}

/** Opens an official address (downloads, legal pages, store) outside the app. Anything else is refused. */
export async function openOfficialUrl(url: string): Promise<boolean> {
  if (!isOfficialUrl(url)) return false;
  if (isNative()) {
    try {
      await FocusDevice.openUrl({ url });
      return true;
    } catch {
      return false;
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}
