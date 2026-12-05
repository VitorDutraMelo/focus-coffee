import { useState } from 'react';
import { Coin } from '../art/Brand';
import { AD_REWARD_COINS, rewardedLeft } from '../domain/monetization';
import { useI18n } from '../i18n';
import { newId } from '../lib/id';
import { isNative } from '../lib/platform';
import { showRewarded } from '../monetization/ads';
import { useGame } from '../store/GameProvider';
import { useToast } from './ui';

/** Optional rewarded video (Android, free users only, daily cap). Never required for anything. */
export function RewardedAdButton({ className = '' }: { className?: string }) {
  const { state, act, now } = useGame();
  const { t } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const left = rewardedLeft(state, now);
  if (!isNative() || !state.onboarded || left <= 0) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const ok = await showRewarded();
        setBusy(false);
        if (!ok) return toast(t('ads.failed'), { tone: 'error' });
        const err = act({ type: 'adReward', rewardId: newId('ad') });
        if (!err) toast(t('ads.rewarded', { n: AD_REWARD_COINS }), { icon: <Coin size={20} /> });
      }}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-yellow-dark/50 bg-yellow/15 px-4 py-2.5 text-left disabled:opacity-60 ${className}`}
    >
      <Coin size={26} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-semibold">{t('ads.watch', { n: AD_REWARD_COINS })}</span>
        <span className="block text-xs text-muted">{t('ads.left', { n: left })}</span>
      </span>
    </button>
  );
}
