// Settings → "About Focus Coffee" (V1.2.1): installed version, build and channel, update check
// for the current channel, what's new, official links and app information for bug reports.
import { useEffect, useState } from 'react';
import { AppIcon } from '../art/Brand';
import { IconRefresh } from '../art/icons';
import { useI18n } from '../i18n';
import { distribution, type Distribution } from '../lib/distribution';
import { openOfficialUrl } from '../lib/device';
import { pushPopup } from '../lib/popups';
import { APP_VERSION } from '../lib/version';
import { checkForUpdate, loadUpdatePrefs, saveUpdatePrefs } from '../update/checker';
import { WHATS_NEW } from '../update/notes';
import { DOWNLOADS_PAGE, OFFICIAL_WEB, PLAY_STORE_URL, SUPPORT_URL } from '../update/official';
import { Button, Card, useToast } from './ui';

type CheckState = 'idle' | 'checking' | 'upToDate' | 'offline' | 'failed';

export function AboutSection() {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [d, setD] = useState<Distribution | null>(null);
  const [check, setCheck] = useState<CheckState>('idle');
  useEffect(() => {
    let live = true;
    void distribution().then((x) => live && setD(x));
    return () => {
      live = false;
    };
  }, []);

  const open = async (url: string) => {
    if (!(await openOfficialUrl(url))) toast(t('update.openFailed'), { tone: 'error' });
  };

  const runCheck = async () => {
    if (!d) return;
    if (d.channel === 'play') return open(PLAY_STORE_URL);
    if (d.channel !== 'github-beta') return;
    if (!navigator.onLine) return setCheck('offline');
    setCheck('checking');
    const r = await checkForUpdate(d.version, { acceptBeta: true, locale });
    saveUpdatePrefs({ ...loadUpdatePrefs(), lastCheck: Date.now() });
    if (r.status === 'update') {
      setCheck('idle');
      // A manual check always shows the pop-up, even for a version dismissed with "Later".
      pushPopup({ kind: 'update', id: `${r.update.version}#manual${Date.now()}`, update: r.update });
    } else setCheck(r.status === 'none' ? 'upToDate' : r.reason === 'network' ? 'offline' : 'failed');
  };

  const info = () =>
    [
      `Focus Coffee ${APP_VERSION}`,
      `${t('about.build')}: ${d?.build ?? '—'}`,
      `${t('about.channel')}: ${d ? t(`about.channels.${d.channel}`) : '—'}`,
      `Platform: ${navigator.userAgent}`,
      `Language: ${locale}`,
    ].join('\n');
  const copyInfo = async () => {
    try {
      await navigator.clipboard.writeText(info());
      toast(t('about.copied'));
    } catch {
      toast(t('storage.saveError'), { tone: 'error' });
    }
  };

  const legal = (page: 'privacy' | 'terms') => `${OFFICIAL_WEB}/legal/${page}.html`;
  const status = check === 'idle' ? null : t(`about.${check}`);
  const hint = d?.channel === 'play' ? t('about.playHint') : d?.channel === 'web' ? t('about.webHint') : null;

  return (
    <Card className="grid grid-cols-1 gap-3 p-5">
      <div className="flex items-center gap-3">
        <AppIcon size={48} />
        <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
          <dt className="text-muted">{t('about.version')}</dt>
          <dd className="font-semibold">{APP_VERSION}</dd>
          <dt className="text-muted">{t('about.build')}</dt>
          <dd className="font-semibold">{d?.build ?? '—'}</dd>
          <dt className="text-muted">{t('about.channel')}</dt>
          <dd className="truncate font-semibold">{d ? t(`about.channels.${d.channel}`) : '—'}</dd>
        </dl>
      </div>
      {(d?.channel === 'github-beta' || d?.channel === 'play') && (
        <Button variant="blue" onClick={() => void runCheck()} disabled={check === 'checking'}>
          <IconRefresh size={20} />
          {check === 'checking' ? t('about.checking') : t('about.check')}
        </Button>
      )}
      {(status || hint) && (
        <p className="text-sm text-muted" role="status">
          {status ?? hint}
        </p>
      )}
      <div className="rounded-2xl bg-cream p-4">
        <div className="font-display font-semibold">{t('about.whatsNew')}</div>
        <ul className="mt-1 list-disc pl-5 text-sm text-muted">
          {WHATS_NEW[locale === 'pt-BR' ? 'pt-BR' : 'en-GB'].map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button size="sm" variant="white" onClick={() => void open(legal('privacy'))}>
          {t('about.privacy')}
        </Button>
        <Button size="sm" variant="white" onClick={() => void open(legal('terms'))}>
          {t('about.terms')}
        </Button>
        <Button size="sm" variant="white" onClick={() => void open(SUPPORT_URL)}>
          {t('about.support')}
        </Button>
        {d?.channel === 'github-beta' && (
          <Button size="sm" variant="white" onClick={() => void open(DOWNLOADS_PAGE)}>
            {t('about.downloads')}
          </Button>
        )}
        <Button size="sm" variant="white" onClick={() => void copyInfo()}>
          {t('about.copyInfo')}
        </Button>
      </div>
    </Card>
  );
}
