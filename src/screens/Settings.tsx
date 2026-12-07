import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../art/Barista';
import { IconBack, IconCheck, IconCrown, IconDownload, IconGlobe, IconRefresh, IconSound, IconUpload, IconBell, IconVibrate } from '../art/icons';
import { isPremium } from '../domain/monetization';
import { privacyOptionsRequired, showPrivacyOptions } from '../monetization/ads';
import { restore } from '../monetization/store';
import { AppIcon } from '../art/Brand';
import { Button, Card, ConfirmModal, Modal, Toggle, ToggleRow, useToast } from '../components/ui';
import { createInitialState } from '../domain/game';
import { CHIMES, inQuietHours, LIMITS, type TimerPrefs } from '../domain/timerModes';
import { isNative } from '../lib/platform';
import type { CharacterId, GameState, ThemePref } from '../domain/types';
import { AmbientPanel } from '../components/AmbientPanel';
import { LOCALES, useI18n } from '../i18n';
import { notificationPermission, requestNotificationPermission, showNotification } from '../lib/notify';
import { feedback } from '../lib/feedback';
import { deviceStatus, openAppSettings, openNotificationSettings, type DeviceStatus } from '../lib/device';
import { useInstallPrompt } from '../lib/pwa';
import { navigate } from '../lib/router';
import { playChime, unlockAudio } from '../lib/sound';

/** Vibration exists in the Android app and in browsers that support it (not desktop/iOS Safari). */
const canVibrate = () => isNative() || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && 'ontouchstart' in window);
import { backupFileName, ImportError, inspectBackup, serializeBackup, type ParsedBackup } from '../storage/backup';
import { listSnapshotInfo, readSnapshot, snapshot, type SnapshotInfo } from '../storage/db';
import { lastBackupAt, markBackupDone, saveTextFile } from '../lib/fileExport';
import { useGame } from '../store/GameProvider';
import { APP_VERSION } from '../lib/version';
import { AboutSection } from '../components/AboutSection';

const CHARACTERS: CharacterId[] = ['mia', 'leo', 'sol', 'kai'];
const THEMES: ThemePref[] = ['system', 'light', 'dark'];

function ThemeSwatch({ kind }: { kind: ThemePref }) {
  const half = (fill: string, side: 'l' | 'r') => <path d={side === 'l' ? 'M24 4a20 20 0 0 0 0 40z' : 'M24 4a20 20 0 0 1 0 40z'} fill={fill} />;
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      {kind === 'system' ? (
        <>
          {half('#FFF4E6', 'l')}
          {half('#2A2430', 'r')}
        </>
      ) : (
        <circle cx="24" cy="24" r="20" fill={kind === 'dark' ? '#2A2430' : '#FFF4E6'} />
      )}
      <circle cx="24" cy="24" r="20" fill="none" stroke="#1A8CFF" strokeWidth="2.5" />
      {kind === 'light' && <circle cx="24" cy="24" r="7" fill="#FFC83D" />}
      {kind === 'dark' && <path d="M28 16a9 9 0 1 0 6 14 8 8 0 0 1-6-14z" fill="#FFE08A" />}
    </svg>
  );
}

export function Settings({ section }: { section?: string | null }) {
  const { state, act, replaceState, now } = useGame();
  const { t, formatDate, formatNumber } = useI18n();
  const toast = useToast();
  const install = useInstallPrompt();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(state.profile.name);
  const [cafeName, setCafeName] = useState(state.profile.cafeName);
  const [pendingImport, setPendingImport] = useState<ParsedBackup | null>(null);
  const [snaps, setSnaps] = useState<SnapshotInfo[] | null>(null);
  const [restoring, setRestoring] = useState<SnapshotInfo | null>(null);
  const [lastBackup, setLastBackup] = useState(lastBackupAt());
  const refreshSnaps = () =>
    void listSnapshotInfo()
      .then(setSnaps)
      .catch(() => setSnaps([]));
  useEffect(refreshSnaps, []);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const saveProfile = () => {
    act({ type: 'updateProfile', name, cafeName });
    toast(t('common.save'), { icon: <IconCheck size={18} className="text-green-dark" /> });
  };

  const exportBackup = async () => {
    try {
      const how = await saveTextFile(backupFileName(), serializeBackup(state));
      markBackupDone();
      setLastBackup(Date.now());
      toast(how === 'shared' ? t('settings.shared') : t('settings.exportSuccess'));
    } catch {
      toast(t('storage.saveError'), { tone: 'error' });
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setPendingImport(inspectBackup(text));
    } catch (e) {
      const code = e instanceof ImportError ? e.code : 'invalidData';
      toast(t(`settings.importErrors.${code}`), { tone: 'error' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const timerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (section === 'timer') timerRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [section]);
  const tp = state.settings.timer;
  const setTimer = (patch: Partial<TimerPrefs>) => act({ type: 'updateSettings', patch: { timer: { ...tp, ...patch } } });
  const np = state.settings.notify;
  const setNotify = (patch: Partial<typeof np>) => act({ type: 'updateSettings', patch: { notify: { ...np, ...patch } } });

  const testNotification = async () => {
    unlockAudio();
    if (isNative()) {
      const m = await import('../native/notifications');
      const r = await m.scheduleTestNotification(state.settings.locale, np.vibrate);
      if (r === 'scheduled') toast(t('settings.testScheduled'), { icon: <IconBell size={18} /> });
      else toast(t(r === 'denied' ? 'settings.testDenied' : 'settings.testError'), { tone: 'error' });
      return;
    }
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') return toast(t(perm === 'unsupported' ? 'settings.notificationsUnsupported' : 'settings.testDenied'), { tone: 'error' });
    await showNotification(t('notifications.testTitle'), t('notifications.testBody'), { test: true });
    toast(t('settings.testShown'), { icon: <IconBell size={18} /> });
  };

  const toggleNotifications = async (on: boolean) => {
    setNotifyMsg(null);
    if (!on) return act({ type: 'updateSettings', patch: { notifications: false } });
    const perm = await requestNotificationPermission();
    if (perm === 'granted') act({ type: 'updateSettings', patch: { notifications: true } });
    else setNotifyMsg(perm === 'unsupported' ? t('settings.notificationsUnsupported') : t('settings.notificationsDenied'));
  };

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-3xl px-4">
        <header className="flex items-center gap-3 pt-5">
          <button type="button" onClick={() => history.length > 1 ? history.back() : navigate('home')} className="grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft lg:hidden" aria-label={t('common.back')}>
            <IconBack />
          </button>
          <h1 className="font-display text-3xl font-bold">{t('settings.title')}</h1>
        </header>

        <Section title={t('premium.title')}>
          <Card className="divide-y divide-tint/10 p-0">
            <button type="button" onClick={() => navigate('premium')} className="w-full text-left">
              <Row icon={<IconCrown size={22} />} title={isPremium(state, now) ? t('premium.active') : t('paywall.getPremium')} hint={t('premium.subtitle')}>
                <span className="text-muted">›</span>
              </Row>
            </button>
            {isNative() && (
              <Row icon={<IconRefresh />} title={t('premium.restore')}>
                <Button size="sm" variant="white" onClick={() => void restore(false)}>
                  {t('premium.restore')}
                </Button>
              </Row>
            )}
            {isNative() && privacyOptionsRequired() && (
              <Row icon={<IconGlobe />} title={t('ads.privacy')} hint={t('ads.privacyHint')}>
                <Button size="sm" variant="white" onClick={() => void showPrivacyOptions()}>
                  ›
                </Button>
              </Row>
            )}
          </Card>
        </Section>

        <Section title={t('settings.profileSection')}>
          <Card className="grid grid-cols-1 gap-4 p-5">
            <Field label={t('settings.name')} value={name} onChange={setName} maxLength={30} />
            <Field label={t('settings.cafeName')} value={cafeName} onChange={setCafeName} maxLength={40} />
            <div>
              <span className="mb-2 block font-display text-sm font-medium text-muted">{t('settings.character')}</span>
              <div className="flex gap-3">
                {CHARACTERS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={state.profile.characterId === c}
                    aria-label={t(`characters.${c}`)}
                    onClick={() => act({ type: 'updateProfile', characterId: c })}
                    className={`rounded-full p-1 transition ${state.profile.characterId === c ? 'bg-yellow' : 'bg-transparent'}`}
                  >
                    <Avatar id={c} size={52} ring={false} />
                  </button>
                ))}
              </div>
            </div>
            <Button
              variant="blue"
              disabled={!name.trim() || !cafeName.trim() || (name === state.profile.name && cafeName === state.profile.cafeName)}
              onClick={saveProfile}
            >
              {t('common.save')}
            </Button>
          </Card>
        </Section>

        <Section title={t('settings.preferences')}>
          <Card className="divide-y divide-tint/5">
            <Row icon={<IconGlobe />} title={t('settings.language')}>
              <select
                value={state.settings.locale}
                onChange={(e) => act({ type: 'updateSettings', patch: { locale: e.target.value as GameState['settings']['locale'] } })}
                className="h-10 rounded-full bg-cream px-3 font-display outline-none"
                aria-label={t('settings.language')}
              >
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    {t(`languages.${l}`)}
                  </option>
                ))}
              </select>
            </Row>
            <Row icon={<IconSound />} title={t('settings.sound')} hint={t('settings.soundHint')}>
              <button
                type="button"
                className="-my-3 mr-2 px-1 py-3 text-sm font-semibold text-blue"
                onClick={() => {
                  unlockAudio();
                  feedback('test', { sound: true, vibrate: np.vibrate, chime: state.settings.chime });
                }}
              >
                {t('settings.testSound')}
              </button>
              <Toggle checked={state.settings.sound} onChange={(v) => act({ type: 'updateSettings', patch: { sound: v } })} label={t('settings.sound')} />
            </Row>
            {canVibrate() && (
              <Row icon={<IconVibrate />} title={t('settings.vibration')} hint={t('settings.vibrationHint')}>
                <Toggle checked={np.vibrate} onChange={(v) => setNotify({ vibrate: v })} label={t('settings.vibration')} />
              </Row>
            )}
            <Row icon={<IconBell />} title={t('settings.notifications')} hint={notifyMsg ?? t('settings.notificationsHint')}>
              <Toggle
                checked={state.settings.notifications && (isNative() || notificationPermission() === 'granted')}
                onChange={(v) => void toggleNotifications(v)}
                label={t('settings.notifications')}
              />
            </Row>
            {state.settings.notifications && (
              <div className="grid grid-cols-1 gap-3 p-4 pl-[4.25rem]">
                <NotifyStatusHint />
                <ToggleRow checked={np.session} onChange={(v) => setNotify({ session: v })} label={t('settings.notifySession')} />
                <ToggleRow checked={np.break} onChange={(v) => setNotify({ break: v })} label={t('settings.notifyBreak')} />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-semibold">{t('settings.notifyTasks')}</div>
                    <div className="text-sm text-muted">{t('settings.notifyTasksHint')}</div>
                  </div>
                  <Toggle checked={np.tasks} onChange={(v) => setNotify({ tasks: v })} label={t('settings.notifyTasks')} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-semibold">{t('settings.notifyDaily')}</div>
                    <div className="text-sm text-muted">{t('settings.notifyDailyHint')}</div>
                  </div>
                  <input
                    type="time"
                    value={np.daily ?? ''}
                    onChange={(e) => setNotify({ daily: e.target.value || null })}
                    aria-label={t('settings.notifyDaily')}
                    className="h-10 rounded-full bg-cream px-3 font-display outline-none"
                  />
                </div>
                {np.daily && inQuietHours(Number(np.daily.slice(0, 2)) * 60 + Number(np.daily.slice(3)), np.quiet) && (
                  <p className="rounded-2xl bg-butter p-3 text-xs text-ink">{t('settings.dailyInQuiet')}</p>
                )}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-semibold">{t('settings.notifyGoal')}</div>
                    <div className="text-sm text-muted">{t('settings.notifyGoalHint')}</div>
                  </div>
                  <Toggle checked={np.goal} onChange={(v) => setNotify({ goal: v })} label={t('settings.notifyGoal')} />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-display font-semibold">{t('settings.quietHours')}</div>
                      <div className="text-sm text-muted">{t('settings.quietHoursHint')}</div>
                    </div>
                    <Toggle checked={np.quiet.enabled} onChange={(v) => setNotify({ quiet: { ...np.quiet, enabled: v } })} label={t('settings.quietHours')} />
                  </div>
                  {np.quiet.enabled && (
                    <div className="grid grid-cols-[auto_auto] items-center justify-start gap-2 text-sm">
                      <span className="text-muted">{t('settings.quietFrom')}</span>
                      <input
                        type="time"
                        value={np.quiet.start}
                        onChange={(e) => e.target.value && setNotify({ quiet: { ...np.quiet, start: e.target.value } })}
                        aria-label={`${t('settings.quietHours')} ${t('settings.quietFrom')}`}
                        className="h-10 rounded-full bg-cream px-3 font-display outline-none"
                      />
                      <span className="text-muted">{t('settings.quietTo')}</span>
                      <input
                        type="time"
                        value={np.quiet.end}
                        onChange={(e) => e.target.value && setNotify({ quiet: { ...np.quiet, end: e.target.value } })}
                        aria-label={`${t('settings.quietHours')} ${t('settings.quietTo')}`}
                        className="h-10 rounded-full bg-cream px-3 font-display outline-none"
                      />
                    </div>
                  )}
                </div>
                <Button size="sm" variant="white" className="justify-self-start" onClick={() => void testNotification()}>
                  <IconBell size={18} />
                  {t('settings.testNotification')}
                </Button>
                {!isNative() && <p className="rounded-2xl bg-butter p-3 text-xs text-ink">{t('settings.notifyNativeOnly')}</p>}
                {isNative() && <p className="text-xs text-muted">{t('settings.notifyHowItWorks')}</p>}
                <ExactAlarmHint />
              </div>
            )}
          </Card>
        </Section>

        <section ref={timerRef} className="mt-6 scroll-mt-6">
          <h2 className="mb-2 px-1 font-display text-lg font-semibold text-muted">{t('settings.timerSection')}</h2>
          <Card className="grid grid-cols-1 gap-3 p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <NumberField label={t('settings.pomodoroFocus')} value={tp.pomodoroFocus} range={LIMITS.focus} onCommit={(v) => setTimer({ pomodoroFocus: v })} />
              <NumberField label={t('settings.shortBreak')} value={tp.shortBreak} range={LIMITS.break} onCommit={(v) => setTimer({ shortBreak: v })} />
              <NumberField label={t('settings.longBreak')} value={tp.longBreak} range={LIMITS.break} onCommit={(v) => setTimer({ longBreak: v })} />
              <NumberField label={t('settings.longEvery')} value={tp.longEvery} range={LIMITS.longEvery} onCommit={(v) => setTimer({ longEvery: v })} />
              <NumberField label={t('settings.deepMinutes')} value={tp.deepMinutes} range={LIMITS.deep} onCommit={(v) => setTimer({ deepMinutes: v })} />
            </div>
            <ToggleRow checked={tp.autoBreak} onChange={(v) => setTimer({ autoBreak: v })} label={t('focus.autoBreak')} />
            <ToggleRow checked={tp.autoFocus} onChange={(v) => setTimer({ autoFocus: v })} label={t('focus.autoFocus')} />
            <p className="text-xs text-muted">{t('focus.autoHint')}</p>
            <div>
              <div className="mb-2 font-display font-semibold">{t('settings.chime')}</div>
              <div className="flex flex-wrap gap-2">
                {CHIMES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={state.settings.chime === c}
                    onClick={() => {
                      unlockAudio();
                      playChime(c);
                      act({ type: 'updateSettings', patch: { chime: c } });
                    }}
                    className={`inline-flex h-10 items-center gap-2 rounded-full px-4 font-display text-sm font-medium ${state.settings.chime === c ? 'bg-blue text-white' : 'bg-cream'}`}
                  >
                    <IconSound size={16} />
                    {t(`settings.chimes.${c}`)}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </section>

        <Section title={t('settings.appearance')}>
          <Card className="p-4">
            <div className="mb-2 font-display font-semibold">{t('settings.theme')}</div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('settings.theme')}>
              {THEMES.map((th) => (
                <button
                  key={th}
                  type="button"
                  role="radio"
                  aria-checked={state.settings.theme === th}
                  onClick={() => act({ type: 'updateSettings', patch: { theme: th } })}
                  className={`pressable flex flex-col items-center gap-2 rounded-2xl p-3 font-display text-sm font-medium ${
                    state.settings.theme === th ? 'bg-blue-light ring-2 ring-blue' : 'bg-cream'
                  }`}
                >
                  <ThemeSwatch kind={th} />
                  {t(`settings.themes.${th}`)}
                </button>
              ))}
            </div>
          </Card>
        </Section>

        <Section title={t('ambient.title')}>
          <Card className="p-4">
            <p className="mb-3 text-sm text-muted">{t('ambient.subtitle')}</p>
            <AmbientPanel />
          </Card>
        </Section>

        <Section title={t('settings.data')}>
          <Card className="grid grid-cols-1 gap-3 p-5">
            <p className="rounded-2xl bg-butter p-4 text-sm leading-relaxed text-ink">{t('settings.dataInfo')}</p>
            <p className="text-sm text-muted">{t('settings.backupInfo')}</p>
            <p className="text-sm font-semibold">{lastBackup ? t('settings.lastBackup', { date: formatDate(lastBackup, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }) : t('settings.neverBackedUp')}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button variant="blue" onClick={() => void exportBackup()}>
                <IconDownload size={20} />
                {t('settings.export')}
              </Button>
              <Button variant="white" onClick={() => fileRef.current?.click()}>
                <IconUpload size={20} />
                {t('settings.import')}
              </Button>
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
            <div className="mt-2 min-w-0 rounded-2xl bg-cream p-4">
              <div className="font-display font-semibold">{t('settings.snapshots')}</div>
              <p className="text-sm text-muted">{t('settings.snapshotsHint')}</p>
              <ul className="mt-2 grid grid-cols-1 gap-2">
                {snaps?.length === 0 && <li className="text-sm text-muted">{t('settings.noSnapshots')}</li>}
                {snaps?.slice(0, 8).map((sn) => (
                  <li key={sn.key} className="flex items-center gap-2 rounded-xl bg-surface p-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{t(`settings.reasons.${sn.reason}` as never)}</div>
                      <div className="truncate text-xs text-muted">
                        {t('settings.snapshotLine', { date: formatDate(sn.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), coins: formatNumber(sn.coins), sessions: sn.sessions })}
                      </div>
                    </div>
                    {sn.readable ? (
                      <Button size="sm" variant="white" onClick={() => setRestoring(sn)}>
                        {t('settings.restore')}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted">{t('settings.unreadable')}</span>
                    )}
                  </li>
                ))}
              </ul>
              <Button
                size="sm"
                variant="white"
                className="mt-3"
                onClick={async () => {
                  try {
                    await snapshot('manual');
                    toast(t('settings.snapshotSaved'));
                    refreshSnaps();
                  } catch {
                    toast(t('storage.saveError'), { tone: 'error' });
                  }
                }}
              >
                {t('settings.snapshotNow')}
              </Button>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button variant="white" onClick={() => act({ type: 'restartOnboarding' })}>
                <IconRefresh size={20} />
                {t('settings.replayOnboarding')}
              </Button>
              <Button variant="danger" onClick={() => setResetOpen(true)}>
                {t('settings.reset')}
              </Button>
            </div>
          </Card>
        </Section>

        <Section title={t('about.title')}>
          <AboutSection />
        </Section>

        <div className="mt-8 flex flex-col items-center gap-2 text-center text-sm text-muted">
          <AppIcon size={48} />
          {install && (
            <Button size="sm" variant="yellow" onClick={() => void install()}>
              {t('settings.install')}
            </Button>
          )}
          <p className="font-display font-semibold text-brown">{t('app.slogan')}</p>
          <p>{t('settings.version', { v: APP_VERSION })}</p>
          <p className="max-w-sm">{t('settings.credits')}</p>
        </div>
      </div>

      <ConfirmModal
        open={!!pendingImport}
        title={t('settings.importPreviewTitle')}
        message={
          pendingImport
            ? `${t('settings.importPreview', { cafe: pendingImport.summary.cafeName, coins: formatNumber(pendingImport.summary.coins), sessions: pendingImport.summary.sessions, items: pendingImport.summary.items })}${
                pendingImport.exportedAt ? `\n${t('settings.importFrom', { date: formatDate(pendingImport.exportedAt, { day: 'numeric', month: 'short', year: 'numeric' }), version: pendingImport.appVersion ?? '1.0' })}` : ''
              }\n\n${t('settings.importConfirm')}`
            : ''
        }
        confirmLabel={t('settings.import')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setPendingImport(null)}
        onConfirm={async () => {
          const next = pendingImport?.state;
          setPendingImport(null);
          if (!next) return;
          try {
            await replaceState(next, 'pre-import');
            refreshSnaps();
            toast(t('settings.importSuccess'));
          } catch {
            toast(t('storage.saveError'), { tone: 'error' });
          }
        }}
      />

      <ConfirmModal
        open={!!restoring}
        title={t('settings.restore')}
        message={t('settings.restoreConfirm')}
        confirmLabel={t('settings.restore')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setRestoring(null)}
        onConfirm={async () => {
          const key = restoring?.key;
          setRestoring(null);
          if (!key) return;
          const next = await readSnapshot(key).catch(() => null);
          if (!next) return toast(t('settings.importErrors.invalidData'), { tone: 'error' });
          try {
            await replaceState({ ...next, pendingReward: null, pendingAchievements: [], pendingCelebrations: [] }, 'pre-restore');
            refreshSnaps();
            toast(t('settings.restored'));
          } catch {
            toast(t('storage.saveError'), { tone: 'error' });
          }
        }}
      />

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title={t('settings.resetTitle')}>
        <p className="text-muted">{t('settings.resetText', { word: t('settings.resetWord') })}</p>
        <input
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          aria-label={t('settings.resetWord')}
          className="mt-4 h-14 w-full rounded-2xl border-2 border-surface bg-surface px-4 text-center font-display text-xl tracking-widest shadow-soft outline-none focus:border-coral"
        />
        <div className="mt-5 flex gap-3">
          <Button variant="white" className="flex-1" onClick={() => setResetOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={resetText.trim().toUpperCase() !== t('settings.resetWord')}
            onClick={async () => {
              setResetOpen(false);
              setResetText('');
              await replaceState(createInitialState(state.settings.locale), 'pre-reset');
              refreshSnaps();
              toast(t('settings.resetDone'));
              navigate('home');
            }}
          >
            {t('settings.reset')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 px-1 font-display text-lg font-semibold text-muted">{title}</h2>
      {children}
    </section>
  );
}

function Row({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-light text-blue">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-display font-semibold">{title}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center">{children}</div>
    </div>
  );
}

/** Integer input that clamps and saves when editing ends. */
function NumberField({ label, value, range, onCommit }: { label: string; value: number; range: readonly [number, number]; onCommit: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setText(String(value));
  }
  const commit = () => {
    const n = Math.round(Number(text));
    const v = Number.isFinite(n) ? Math.min(range[1], Math.max(range[0], n)) : value;
    setText(String(v));
    if (v !== value) onCommit(v);
  };
  return (
    <label className="grid grid-cols-1 gap-1">
      <span className="text-xs font-medium leading-tight text-muted">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={range[0]}
        max={range[1]}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="h-11 rounded-2xl bg-cream px-3 font-display text-lg outline-none focus:ring-2 focus:ring-blue"
      />
    </label>
  );
}

function Field({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (s: string) => void; maxLength: number }) {
  return (
    <label className="grid grid-cols-1 gap-1.5">
      <span className="font-display text-sm font-medium text-muted">{label}</span>
      <input
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-2xl border-2 border-cream bg-cream px-4 font-display text-lg outline-none focus:border-blue"
      />
    </label>
  );
}

/** Android 12+: timer alerts are exact only when "Alarms & reminders" is allowed for the app. */
function ExactAlarmHint() {
  const { t } = useI18n();
  const [status, setStatus] = useState<'granted' | 'denied' | 'unknown'>('unknown');
  useEffect(() => {
    if (!isNative()) return;
    let live = true;
    const check = () => void import('../native/notifications').then((m) => m.exactAlarmStatus()).then((s) => live && setStatus(s));
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  if (status !== 'denied') return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-butter p-3 text-ink">
      <div className="min-w-0">
        <div className="font-display font-semibold">{t('notifications.exactTitle')}</div>
        <div className="text-xs">{t('notifications.exactHint')}</div>
      </div>
      <Button size="sm" variant="white" onClick={() => void import('../native/notifications').then((m) => m.openExactAlarmSettings())}>
        {t('notifications.exactAllow')}
      </Button>
    </div>
  );
}

/** Android only: notifications blocked in system settings, or battery use restricted. */
function NotifyStatusHint() {
  const { t } = useI18n();
  const [st, setSt] = useState<DeviceStatus | null>(null);
  useEffect(() => {
    if (!isNative()) return;
    let live = true;
    const check = () => void deviceStatus(0).then((s) => live && setSt(s));
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  if (!st) return null;
  const blocked = st.notificationsEnabled === false;
  if (!blocked && !st.backgroundRestricted) return null;
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-butter p-3 text-ink">
      <div className="min-w-0 text-xs">{blocked ? t('settings.notifyBlocked') : t('settings.batteryRestricted')}</div>
      <Button size="sm" variant="white" onClick={() => void (blocked ? openNotificationSettings() : openAppSettings())}>
        {t('settings.openSettings')}
      </Button>
    </div>
  );
}
