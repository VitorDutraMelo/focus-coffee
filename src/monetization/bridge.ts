// Connects purchases and ads to the game state (mounted once in App).
import { useEffect, useRef } from 'react';
import { isPremium, shouldShowInterstitial } from '../domain/monetization';
import type { GameState } from '../domain/types';
import { isNative } from '../lib/platform';
import type { UiAction } from '../store/GameProvider';
import { initAds, showInterstitial } from './ads';
import { initMonetization } from './store';

export function useMonetizationBridge(state: GameState, act: (a: UiAction) => unknown, now: number): void {
  const ref = useRef(state);
  const actRef = useRef(act);
  useEffect(() => {
    ref.current = state;
    actRef.current = act;
  });

  useEffect(() => {
    if (!isNative()) return;
    void initMonetization({ getState: () => ref.current, apply: (entitlements) => actRef.current({ type: 'setEntitlements', entitlements }) });
  }, []);

  // Consent and ad SDK only after onboarding, and never for Premium subscribers.
  const premium = isPremium(state, now);
  useEffect(() => {
    if (isNative() && state.onboarded && !premium) void initAds();
  }, [state.onboarded, premium]);

  // A light interstitial right after the reward screen of a finished session (never mid-focus).
  const hadReward = useRef(false);
  useEffect(() => {
    const has = !!state.pendingReward;
    if (hadReward.current && !has && isNative()) {
      const s = ref.current;
      if (shouldShowInterstitial(s, Date.now()) && !(s.activeTimer && s.activeTimer.kind === 'focus')) {
        void showInterstitial().then((shown) => shown && actRef.current({ type: 'interstitialShown' }));
      }
    }
    hadReward.current = has;
  }, [state.pendingReward]);
}
