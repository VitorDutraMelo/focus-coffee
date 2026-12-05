// AdMob (Android only): consent first (UMP), then optional rewarded videos, started only by the
// user and never during a focus session. No interstitials, banners or app-open ads exist in the app.
// Premium users never see ads; nothing loads on the web.
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';
import { isNative } from '../lib/platform';

// Google's public sample units: used until real ids are provided at build time.
const SAMPLE = { rewarded: 'ca-app-pub-3940256099942544/5224354917' };
const IDS = {
  rewarded: (import.meta.env.VITE_ADMOB_REWARDED_ID as string | undefined) || SAMPLE.rewarded,
};
export const USING_SAMPLE_ADS = IDS.rewarded === SAMPLE.rewarded;

let ready: Promise<boolean> | null = null;
let privacyRequired = false;

/** Initialises AdMob and gathers consent where the law requires it. Resolves true if ads may load. */
export function initAds(): Promise<boolean> {
  if (!isNative()) return Promise.resolve(false);
  ready ??= (async () => {
    try {
      await AdMob.initialize({ initializeForTesting: USING_SAMPLE_ADS });
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) info = await AdMob.showConsentForm();
      privacyRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
      return info.canRequestAds;
    } catch {
      ready = null;
      return false;
    }
  })();
  return ready;
}

export const privacyOptionsRequired = () => privacyRequired;

export async function showPrivacyOptions(): Promise<void> {
  try {
    await AdMob.showPrivacyOptionsForm();
  } catch {
    /* not available in this region */
  }
}

/** Shows a rewarded video; resolves true only if the user watched it to the end. */
export async function showRewarded(): Promise<boolean> {
  if (!(await initAds())) return false;
  try {
    await AdMob.prepareRewardVideoAd({ adId: IDS.rewarded, isTesting: USING_SAMPLE_ADS });
    const reward = await AdMob.showRewardVideoAd();
    return !!reward;
  } catch {
    return false;
  }
}
