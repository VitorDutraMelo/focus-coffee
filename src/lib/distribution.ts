// Where this copy of the app came from (V1.2.1). Decides how it is updated and whether
// test-only mechanisms (provisional purchases) may run:
//  - 'web'         browser / PWA: updated by the service worker;
//  - 'github-beta' test APK (app id ends with .debug): checks the public downloads repository;
//  - 'play'        Google Play build: only the store updates it; purchases need server proof;
//  - 'appstore'    future iOS build: only the App Store updates it.
import { isNative } from './platform';
import { APP_VERSION } from './version';

export type Channel = 'web' | 'github-beta' | 'play' | 'appstore';

export interface Distribution {
  channel: Channel;
  /** Version used for update comparisons (the web bundle's version, without "-debug"). */
  version: string;
  /** Android versionCode / iOS build number (null on the web). */
  build: string | null;
  appId: string | null;
}

export const TEST_APP_ID_SUFFIX = '.debug';

/** Pure (unit-tested). */
export function channelFor(platform: string, appId: string | null): Channel {
  if (platform === 'ios') return 'appstore';
  if (platform === 'android') return appId?.endsWith(TEST_APP_ID_SUFFIX) ? 'github-beta' : 'play';
  return 'web';
}

/** Commercial channels never run simulations or provisional unlocks. */
export const isCommercial = (c: Channel) => c === 'play' || c === 'appstore';

let cached: Promise<Distribution> | null = null;

export function distribution(): Promise<Distribution> {
  cached ??= (async () => {
    const cap = (globalThis as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
    const platform = isNative() ? (cap?.getPlatform?.() ?? 'web') : 'web';
    if (platform === 'web') return { channel: 'web', version: APP_VERSION, build: null, appId: null };
    try {
      const { App } = await import('@capacitor/app');
      const info = await App.getInfo();
      return { channel: channelFor(platform, info.id), version: APP_VERSION, build: info.build || null, appId: info.id };
    } catch {
      // Unknown: behave like a commercial build (safest: no provisional unlocks, no APK updates).
      return { channel: platform === 'ios' ? 'appstore' : 'play', version: APP_VERSION, build: null, appId: null };
    }
  })();
  return cached;
}

/** Test helper. */
export function setDistributionForTests(d: Distribution | null): void {
  cached = d ? Promise.resolve(d) : null;
}
