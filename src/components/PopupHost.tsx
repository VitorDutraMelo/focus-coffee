// Shows the queued pop-ups one at a time (see lib/popups.ts) and the store messages
// (purchase done, restored, payment errors) from any screen.
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../art/Barista';
import { CatInCup } from '../art/Cat';
import { AchievementBadge, CrownArt } from '../art/illustrations';
import { ItemArt } from '../art/items';
import { focusMinutesFor } from '../domain/timerModes';
import { PACKS, SUBSCRIPTION_ID } from '../domain/monetization';
import { activeMissions } from '../domain/missions';
import { useI18n } from '../i18n';
import { feedback, type FeedbackEvent } from '../lib/feedback';
import { newId } from '../lib/id';
import { dismissPopup, newlyDoneMissions, nextPopup, pushPopup, popupKey, POPUP_EXIT_FALLBACK_MS, POPUP_GAP_MS, setPopupVisible, useQueuedOnScreen, useLocalPopups, useUserModalOpen, type LocalPopup, type Popup } from '../lib/popups';
import { navigate } from '../lib/router';
import { unlockAudio } from '../lib/sound';
import { clearStoreMessage, useStore } from '../monetization/store';
import { RewardModal } from '../screens/Focus';
import { useGame } from '../store/GameProvider';
import { useStoreMessages } from './PaidContent';
import { CelebrationModal, Confetti } from './Celebration';
import { Coin } from '../art/Brand';
import { Button, Modal, useToast } from './ui';

const SOUND_FOR: Partial<Record<Popup['kind'], FeedbackEvent>> = {
  reward: 'reward',
  achievement: 'achievement',
  celebration: 'celebration',
  levelUp: 'celebration',
  purchase: 'celebration',
};

/** Which pop-up is on screen. When the target changes, the current one closes at once; the
 *  next appears only after the previous dialog has fully left the screen (plus a short
 *  gap), so two pop-ups are never visible together. */
function useSequencedPopup(target: Popup | null): Popup | null {
  const targetKey = popupKey(target);
  const [shownKey, setShownKey] = useState<string | null>(null);
  const leaving = useQueuedOnScreen();
  useEffect(() => {
    if (targetKey === shownKey) return;
    const next = shownKey !== null ? null : targetKey;
    const delay = shownKey !== null ? 0 : leaving ? POPUP_EXIT_FALLBACK_MS : POPUP_GAP_MS;
    const timer = window.setTimeout(() => setShownKey(next), delay);
    return () => window.clearTimeout(timer);
  }, [targetKey, shownKey, leaving]);
  return shownKey !== null && shownKey === targetKey ? target : null;
}

export function PopupHost() {
  const { state, act } = useGame();
  const local = useLocalPopups();
  const userModalOpen = useUserModalOpen();
  const target = nextPopup({
    reward: !!state.pendingReward,
    achievement: state.pendingAchievements.length > 0,
    celebration: state.pendingCelebrations.length > 0,
    local,
    userModalOpen,
  });
  const shown = useSequencedPopup(target);
  const shownKey = popupKey(shown);

  useEffect(() => {
    setPopupVisible(shown !== null);
    const ev = shown ? SOUND_FOR[shown.kind] : undefined;
    if (!ev) return;
    const { sound, notify, chime } = state.settings;
    const timer = window.setTimeout(() => feedback(ev, { sound, vibrate: notify.vibrate, chime }), ev === 'reward' ? 400 : 150);
    return () => window.clearTimeout(timer);
    // Only when a new pop-up appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey]);
  useEffect(() => () => setPopupVisible(false), []);

  const localShown = shown && 'id' in shown ? shown : null;
  return (
    <>
      <RewardModal
        open={shown?.kind === 'reward'}
        onBreak={(kind) => {
          unlockAudio();
          act({ type: 'dismissReward' });
          act({ type: 'startTimer', id: newId('s'), kind, minutes: kind === 'shortBreak' ? state.settings.timer.shortBreak : state.settings.timer.longBreak, taskId: null, mode: state.settings.lastMode });
          navigate('focus');
        }}
      />
      <AchievementPopup open={shown?.kind === 'achievement'} />
      <CelebrationModal open={shown?.kind === 'celebration'} />
      <BreakDonePopup popup={localShown?.kind === 'breakDone' ? localShown : null} />
      <LevelUpPopup popup={localShown?.kind === 'levelUp' ? localShown : null} />
      <PurchasePopup popup={localShown?.kind === 'purchase' ? localShown : null} />
      <StoreMessages />
      <MissionWatcher />
    </>
  );
}

function AchievementPopup({ open }: { open: boolean }) {
  const { state, act } = useGame();
  const { t } = useI18n();
  const id = open ? state.pendingAchievements[0] : undefined;
  return (
    <Modal queued open={!!id} onClose={() => act({ type: 'dismissAchievement' })}>
      {id && (
        <div className="relative text-center">
          <Confetti />
          <p className="font-display text-lg font-semibold text-purple">{t('achievements.unlockedToast')}</p>
          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} className="mx-auto my-4 w-fit">
            <AchievementBadge id={id} unlocked size={128} />
          </motion.div>
          <h2 className="font-display text-3xl font-bold">{t(`achievements.${id}.name`)}</h2>
          <p className="mt-1 text-muted">{t(`achievements.${id}.desc`)}</p>
          <Button size="lg" className="mt-6 w-full" onClick={() => act({ type: 'dismissAchievement' })}>
            {t('common.confirm')}
          </Button>
        </div>
      )}
    </Modal>
  );
}

type Of<K extends LocalPopup['kind']> = Extract<LocalPopup, { kind: K }>;

function BreakDonePopup({ popup }: { popup: Of<'breakDone'> | null }) {
  const { state, act } = useGame();
  const { t } = useI18n();
  const close = () => popup && dismissPopup(popup);
  return (
    <Modal queued open={!!popup} onClose={close} title={t('focus.breakDoneTitle')}>
      {popup && (
        <div className="text-center">
          <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mx-auto w-fit">
            <CatInCup awake width={120} height={120} aria-hidden="true" />
          </motion.div>
          <p className="mb-5 mt-2 text-muted">{t('focus.breakDoneText')}</p>
          <Button
            size="lg"
            className="w-full"
            disabled={!!state.activeTimer}
            onClick={() => {
              close();
              unlockAudio();
              const mode = state.settings.lastMode;
              act({ type: 'startTimer', id: newId('s'), kind: 'focus', minutes: focusMinutesFor(mode, state.settings.timer, popup.focusMinutes), taskId: null, mode });
              navigate('focus');
            }}
          >
            {t('focus.startFocusAgain')}
          </Button>
          <Button variant="white" className="mt-3 w-full" onClick={close}>
            {t('common.close')}
          </Button>
        </div>
      )}
    </Modal>
  );
}

function LevelUpPopup({ popup }: { popup: Of<'levelUp'> | null }) {
  const { state } = useGame();
  const { t } = useI18n();
  const close = () => popup && dismissPopup(popup);
  return (
    <Modal queued open={!!popup} onClose={close}>
      {popup && (
        <div className="relative text-center">
          <Confetti />
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 13 }} className="mx-auto my-3 w-fit">
            <Avatar id={state.profile.characterId} look={state.profile.style} size={112} />
          </motion.div>
          <p className="mx-auto w-fit rounded-full bg-purple px-4 py-1.5 font-display font-semibold text-white">{t('popups.levelBadge', { n: popup.level })}</p>
          <h2 className="mt-3 font-display text-3xl font-bold">{t('popups.levelTitle')}</h2>
          <p className="mt-1 text-muted">{t('popups.levelText')}</p>
          <Button size="lg" className="mt-6 w-full" onClick={close}>
            {t('celebrate.great')}
          </Button>
        </div>
      )}
    </Modal>
  );
}

function PurchasePopup({ popup }: { popup: Of<'purchase'> | null }) {
  const { t } = useI18n();
  const close = () => popup && dismissPopup(popup);
  const pack = popup ? PACKS.find((p) => p.id === popup.product) : undefined;
  const premium = popup?.product === SUBSCRIPTION_ID;
  return (
    <Modal queued open={!!popup} onClose={close}>
      {popup && (
        <div className="relative text-center">
          <Confetti />
          <motion.div initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} className="mx-auto my-3 flex w-fit items-end gap-1">
            {pack ? pack.items.slice(0, 3).map((id) => <ItemArt key={id} id={id} size={72} />) : <CrownArt size={110} />}
          </motion.div>
          <h2 className="font-display text-3xl font-bold">{premium || !pack ? t('popups.premiumTitle') : t('popups.packTitle', { pack: t(`packs.names.${pack.id}`) })}</h2>
          <p className="mt-1 text-muted">{premium || !pack ? t('popups.premiumText') : t('popups.packText')}</p>
          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={() => {
              close();
              navigate('shop');
            }}
          >
            {t('popups.seeItems')}
          </Button>
          <Button variant="white" className="mt-3 w-full" onClick={close}>
            {t('common.close')}
          </Button>
        </div>
      )}
    </Modal>
  );
}

/** Store messages from any screen: a successful purchase becomes a pop-up, the rest toasts. */
function StoreMessages() {
  const store = useStore();
  const show = useStoreMessages();
  useEffect(() => {
    if (!store.message) return;
    if (store.message === 'thanks' && store.purchased) {
      pushPurchasePopup(store.purchased);
    } else if (store.message !== 'verifying') {
      show(store.message);
    }
    if (store.message !== 'verifying') clearStoreMessage();
  }, [store.message, store.purchased, show]);
  return null;
}

let purchaseSeq = 0;
const pushPurchasePopup = (product: string) => pushPopup({ kind: 'purchase', id: `${product}#${++purchaseSeq}`, product });

/** "Mission complete" toast when a mission becomes ready to claim (not on start-up). */
function MissionWatcher() {
  const { state, now } = useGame();
  const { t } = useI18n();
  const toast = useToast();
  const seen = useRef<Set<string> | null>(null);
  const list = activeMissions(state, now);
  const doneKeys = list.filter((m) => m.done).map((m) => m.key).join('|');
  useEffect(() => {
    if (seen.current === null) {
      seen.current = new Set(list.filter((m) => m.done).map((m) => m.key));
      return;
    }
    for (const key of newlyDoneMissions(seen.current, list)) {
      const m = list.find((x) => x.key === key)!;
      toast(t('popups.missionDone', { name: t(`missions.names.${m.def.id}`) }), { icon: <Coin size={20} /> });
    }
    list.filter((m) => m.done).forEach((m) => seen.current!.add(m.key));
    // Only when the set of completed missions changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneKeys]);
  return null;
}
