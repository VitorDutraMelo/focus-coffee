// Connects purchases and ads to the game state (mounted once in App).
import { useEffect, useRef } from 'react';
import { inFocus, isPremium } from '../domain/monetization';
import type { GameState } from '../domain/types';
import { isNative } from '../lib/platform';
import type { UiAction } from '../store/GameProvider';
import { initAds } from './ads';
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
  // Not while a focus session runs either (the consent form would interrupt it).
  const focusing = inFocus(state);
  useEffect(() => {
    if (isNative() && state.onboarded && !premium && !focusing) void initAds();
  }, [state.onboarded, premium, focusing]);

  // When Premium expires while the app is open (or a provisional unlock runs out), take the
  // Premium-only items off straight away; coins and progress are untouched.
  const wasPremium = useRef(premium);
  useEffect(() => {
    if (wasPremium.current && !premium) actRef.current({ type: 'setEntitlements', entitlements: ref.current.entitlements });
    wasPremium.current = premium;
  }, [premium]);

  // No interstitials or any other automatic ad: the only ad is the optional rewarded video.
}
