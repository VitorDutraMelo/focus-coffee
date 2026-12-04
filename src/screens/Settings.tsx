import { useRef, useState } from 'react';
import { Avatar } from '../art/Barista';
import { IconBack, IconCheck, IconDownload, IconGlobe, IconRefresh, IconSound, IconUpload, IconBell } from '../art/icons';
import { AppIcon } from '../art/Brand';
import { Button, Card, ConfirmModal, Modal, Toggle, useToast } from '../components/ui';
import { createInitialState } from '../domain/game';
import type { CharacterId, GameState, ThemePref } from '../domain/types';
import { AmbientPanel } from '../components/AmbientPanel';
import { LOCALES, useI18n } from '../i18n';
import { notificationPermission, requestNotificationPermission } from '../lib/notify';
import { useInstallPrompt } from '../lib/pwa';
import { navigate } from '../lib/router';
import { playChime, unlockAudio } from '../lib/sound';
import { backupFileName, ImportError, parseBackup, serializeBackup } from '../storage/backup';
import { useGame } from '../store/GameProvider';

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
export const APP_VERSION = '1.1.0';

export function Settings() {
  const { state, act, replaceState } = useGame();
  const { t } = useI18n();
  const toast = useToast();
  const install = useInstallPrompt();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(state.profile.name);
  const [cafeName, setCafeName] = useState(state.profile.cafeName);
  const [pendingImport, setPendingImport] = useState<GameState | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const saveProfile = () => {
    act({ type: 'updateProfile', name, cafeName });
    toast(t('common.save'), { icon: <IconCheck size={18} className="text-green-dark" /> });
  };

  const exportBackup = () => {
    const blob = new Blob([serializeBackup(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t('settings.exportSuccess'));
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setPendingImport(parseBackup(text));
    } catch (e) {
      const code = e instanceof ImportError ? e.code : 'invalidData';
      toast(t(`settings.importErrors.${code}`), { tone: 'error' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleNotifications = async (on: boolean) => {
    setNotifyMsg(null);
    if (!on) return act({ type: 'updateSettings', patch: { notifications: false } });
    const perm = await requestNotificationPermission();
    if (perm === 'granted') act({ type: 'updateSettings', patch: { notifications: true } });
    else setNotifyMsg(perm === 'unsupported' ? t('settings.notificationsUnsupported') : t('settings.notificationsDenied'));
  };

  return (
    <div className="pt-safe pb-32 lg:pb-10">
      <div className="mx-auto max-w-3xl px-4">
        <header className="flex items-center gap-3 pt-5">
          <button type="button" onClick={() => history.length > 1 ? history.back() : navigate('home')} className="grid size-11 place-items-center rounded-full bg-surface text-blue shadow-soft lg:hidden" aria-label={t('common.back')}>
            <IconBack />
          </button>
          <h1 className="font-display text-3xl font-bold">{t('settings.title')}</h1>
        </header>

        <Section title={t('settings.profileSection')}>
          <Card className="grid gap-4 p-5">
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
                className="mr-2 text-sm font-semibold text-blue"
                onClick={() => {
                  unlockAudio();
                  playChime('complete');
                }}
              >
                {t('settings.testSound')}
              </button>
              <Toggle checked={state.settings.sound} onChange={(v) => act({ type: 'updateSettings', patch: { sound: v } })} label={t('settings.sound')} />
            </Row>
            <Row icon={<IconBell />} title={t('settings.notifications')} hint={notifyMsg ?? t('settings.notificationsHint')}>
              <Toggle
                checked={state.settings.notifications && notificationPermission() === 'granted'}
                onChange={(v) => void toggleNotifications(v)}
                label={t('settings.notifications')}
              />
            </Row>
          </Card>
        </Section>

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
          <Card className="grid gap-3 p-5">
            <p className="rounded-2xl bg-butter p-4 text-sm leading-relaxed text-ink">{t('settings.dataInfo')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button variant="blue" onClick={exportBackup}>
                <IconDownload size={20} />
                {t('settings.export')}
              </Button>
              <Button variant="white" onClick={() => fileRef.current?.click()}>
                <IconUpload size={20} />
                {t('settings.import')}
              </Button>
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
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
        title={t('settings.import')}
        message={t('settings.importConfirm')}
        confirmLabel={t('settings.import')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setPendingImport(null)}
        onConfirm={async () => {
          const next = pendingImport;
          setPendingImport(null);
          if (!next) return;
          try {
            await replaceState(next, 'pre-import');
            toast(t('settings.importSuccess'));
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

function Field({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (s: string) => void; maxLength: number }) {
  return (
    <label className="grid gap-1.5">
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
