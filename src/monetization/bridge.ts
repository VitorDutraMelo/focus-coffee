// Connects purchases and ads to the game state (mounted once in App).
import { useEffect, useRef } from 'react';
import { inFocus, isPremium } from '../domain/monetization';
import type { GameState } from '../domain/types';
import { isNative } from '../lib/platform';
import type { UiAction } from '../store/GameProvider';
import { initAds } from './ads';
import { initMonetization } from './store';
import { pushPopup } from '../lib/popups';

/** "Premium has ended" pop-up, once per subscription period. */
function notifyExpired(until: number | null): void {
  const key = 'fc-premium-expired-seen';
  const id = String(until ?? 0);
  try {
    if (localStorage.getItem(key) === id) return;
    localStorage.setItem(key, id);
  } catch {
    /* show it anyway */
  }
  pushPopup({ kind: 'subscriptionExpired', id });
}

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
    if (wasPremium.current && !premium) {
      actRef.current({ type: 'setEntitlements', entitlements: ref.current.entitlements });
      notifyExpired(ref.current.entitlements.premium.until);
    }
    wasPremium.current = premium;
  }, [premium]);
  // Expired while the app was closed: the saved subscription is still marked active but its end has passed.
  useEffect(() => {
    const p = state.entitlements.premium;
    if (p.active && p.until !== null && p.until <= Date.now() && !premium) notifyExpired(p.until);
    // Once, with the state loaded at start-up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // No interstitials or any other automatic ad: the only ad is the optional rewarded video.
}
