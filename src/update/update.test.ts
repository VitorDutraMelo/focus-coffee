import { afterEach, describe, expect, it, vi } from 'vitest';
import { channelFor, distribution, isCommercial, setDistributionForTests } from '../lib/distribution';
import { nextPopup, type LocalPopup } from '../lib/popups';
import { APP_VERSION } from '../lib/version';
import { AUTO_CHECK_EVERY_MS, checkForUpdate, cleanNotes, pickUpdate, shouldAutoCheck, shouldOffer, type GithubRelease } from './checker';
import { isOfficialUrl, RELEASE_ASSET_PREFIX } from './official';
import { compareVersions, parseVersion } from './version';
import deviceJava from '../../android/app/src/main/java/com/focuscoffee/app/device/DevicePlugin.java?raw';
import { ALLOWED_OPEN_HOSTS } from './official';

const v = (s: string) => parseVersion(s)!;
const cmp = (a: string, b: string) => Math.sign(compareVersions(v(a), v(b)));

function release(tag: string, o: Partial<GithubRelease> & { size?: number; url?: string; asset?: string } = {}): GithubRelease {
  const version = tag.replace(/^v/, '');
  const name = o.asset ?? `focus-coffee-${version}-debug.apk`;
  return {
    tag_name: tag,
    draft: o.draft ?? false,
    prerelease: o.prerelease ?? false,
    body: o.body ?? 'Notes',
    published_at: '2026-12-01T00:00:00Z',
    assets: [{ name, size: o.size ?? 9_000_000, browser_download_url: o.url ?? `${RELEASE_ASSET_PREFIX}${tag}/${name}` }],
  };
}
const opts = { acceptBeta: true, locale: 'pt-BR' };

describe('version comparison', () => {
  it('parses and rejects', () => {
    expect(v('v1.2.1')).toEqual({ major: 1, minor: 2, patch: 1, pre: '' });
    expect(v('1.3.0-beta.2+77').pre).toBe('beta.2');
    for (const bad of ['', '1.2', 'latest', '1.2.3.4', 'v1.x.0', '1.2.3-']) expect(parseVersion(bad)).toBeNull();
  });
  it('orders numerically, stable after its pre-releases', () => {
    expect(cmp('1.2.10', '1.2.9')).toBe(1);
    expect(cmp('1.10.0', '1.9.9')).toBe(1);
    expect(cmp('2.0.0', '1.99.99')).toBe(1);
    expect(cmp('1.2.1', 'v1.2.1')).toBe(0);
    expect(cmp('1.3.0', '1.3.0-beta.9')).toBe(1);
    expect(cmp('1.3.0-beta.10', '1.3.0-beta.9')).toBe(1);
    expect(cmp('1.3.0-alpha', '1.3.0-beta')).toBe(-1);
    expect(cmp('1.3.0-beta.1', '1.2.9')).toBe(1);
  });
});

describe('choosing an update', () => {
  it('never offers the same or an older version (no downgrade)', () => {
    expect(pickUpdate([release('v1.2.1'), release('v1.2.0'), release('v1.0.0')], '1.2.1', opts)).toBeNull();
  });
  it('picks the newest valid release', () => {
    const u = pickUpdate([release('v1.2.2'), release('v1.3.0'), release('v1.2.5')], '1.2.1', opts);
    expect(u?.version).toBe('1.3.0');
    expect(u?.apkUrl).toBe(`${RELEASE_ASSET_PREFIX}v1.3.0/focus-coffee-1.3.0-debug.apk`);
    expect(u?.beta).toBe(false);
  });
  it('separates beta from stable', () => {
    const rs = [release('v1.3.0', { prerelease: true }), release('v1.2.2')];
    expect(pickUpdate(rs, '1.2.1', { ...opts, acceptBeta: false })?.version).toBe('1.2.2');
    expect(pickUpdate(rs, '1.2.1', opts)).toMatchObject({ version: '1.3.0', beta: true });
    expect(pickUpdate([release('v1.3.0-rc.1')], '1.2.1', { ...opts, acceptBeta: false })).toBeNull();
  });
  it('ignores drafts, wrong files and addresses outside the official repository', () => {
    const rs = [
      release('v1.3.0', { draft: true }),
      release('v1.3.1', { asset: 'focus-coffee-1.3.1-release.apk' }),
      release('v1.3.2', { size: 1200 }),
      release('v1.3.3', { url: 'https://evil.example/focus-coffee-1.3.3-debug.apk' }),
      release('v1.3.4', { url: `${RELEASE_ASSET_PREFIX}v9.9.9/focus-coffee-1.3.4-debug.apk` }),
      release('nightly'),
    ];
    expect(pickUpdate(rs, '1.2.1', opts)).toBeNull();
  });
  it('never offers anything when the installed version is unknown', () => {
    expect(pickUpdate([release('v9.0.0')], 'garbage', opts)).toBeNull();
  });
  it('keeps release notes as plain text in the right language', () => {
    const body = '## pt-BR\n**Novo**: [link](https://x) <b>ok</b>\n## en-GB\nNew things';
    expect(cleanNotes(body, 'pt-BR')).toBe('Novo: link ok');
    expect(cleanNotes(body, 'en-GB')).toBe('New things');
    expect(cleanNotes('x'.repeat(5000), 'en-GB').length).toBe(1200);
  });
});

describe('checking for updates over the network', () => {
  const res = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  it('reports an update', async () => {
    const f = vi.fn(() => res(200, [release('v1.2.2')]));
    expect(await checkForUpdate('1.2.1', opts, f as never)).toMatchObject({ status: 'update', update: { version: '1.2.2' } });
    expect(f.mock.calls[0]).toMatchObject([expect.stringContaining('api.github.com/repos/VitorDutraMelo/focus-coffee-downloads/releases'), { credentials: 'omit' }]);
  });
  it('fails safely: offline, rate limit, missing repository, invalid answer, timeout', async () => {
    expect(await checkForUpdate('1.2.1', opts, (() => Promise.reject(new TypeError('offline'))) as never)).toEqual({ status: 'error', reason: 'network' });
    expect(await checkForUpdate('1.2.1', opts, (() => res(403, {})) as never)).toEqual({ status: 'error', reason: 'rate' });
    expect(await checkForUpdate('1.2.1', opts, (() => res(404, {})) as never)).toEqual({ status: 'none' });
    expect(await checkForUpdate('1.2.1', opts, (() => res(500, {})) as never)).toEqual({ status: 'error', reason: 'network' });
    expect(await checkForUpdate('1.2.1', opts, (() => res(200, { message: 'x' })) as never)).toEqual({ status: 'error', reason: 'invalid' });
    const hang = ((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener('abort', () => rej(new Error('abort'))))) as never;
    expect(await checkForUpdate('1.2.1', opts, hang, 10)).toEqual({ status: 'error', reason: 'network' });
  });
});

describe('when the update pop-up appears', () => {
  it('checks at most every 12 hours (and again if the clock went back)', () => {
    expect(shouldAutoCheck({ lastCheck: 1000, dismissed: null }, 1000 + AUTO_CHECK_EVERY_MS - 1)).toBe(false);
    expect(shouldAutoCheck({ lastCheck: 1000, dismissed: null }, 1000 + AUTO_CHECK_EVERY_MS)).toBe(true);
    expect(shouldAutoCheck({ lastCheck: 5000, dismissed: null }, 10)).toBe(true);
  });
  it('"Later" hides that version only', () => {
    const u = pickUpdate([release('v1.2.2')], '1.2.1', opts)!;
    expect(shouldOffer(u, { lastCheck: 0, dismissed: '1.2.2' })).toBe(false);
    expect(shouldOffer(u, { lastCheck: 0, dismissed: '1.2.1' })).toBe(true);
  });
  it('waits until focus ends', () => {
    const update = pickUpdate([release('v1.2.2')], '1.2.1', opts)!;
    const local: LocalPopup[] = [{ kind: 'update', id: '1.2.2', update }];
    expect(nextPopup({ local, focusing: true } as never)).toBeNull();
    expect(nextPopup({ local, focusing: false } as never)).toMatchObject({ kind: 'update' });
  });
});

describe('distribution channels', () => {
  afterEach(() => setDistributionForTests(null));
  it('keeps test and commercial builds apart', () => {
    expect(channelFor('android', 'com.focuscoffee.app.debug')).toBe('github-beta');
    expect(channelFor('android', 'com.focuscoffee.app')).toBe('play');
    expect(channelFor('android', null)).toBe('play');
    expect(channelFor('ios', 'com.focuscoffee.app')).toBe('appstore');
    expect(channelFor('web', null)).toBe('web');
    expect(isCommercial('play') && isCommercial('appstore')).toBe(true);
    expect(isCommercial('github-beta') || isCommercial('web')).toBe(false);
  });
  it('the web build reports the bundle version', async () => {
    expect(await distribution()).toMatchObject({ channel: 'web', version: APP_VERSION });
  });
});

describe('official addresses', () => {
  it('opens only https pages of the allowed hosts', () => {
    expect(isOfficialUrl('https://github.com/VitorDutraMelo/focus-coffee-downloads/releases')).toBe(true);
    expect(isOfficialUrl('https://play.google.com/store/apps/details?id=com.focuscoffee.app')).toBe(true);
    for (const bad of ['http://github.com/x', 'https://github.com.evil.io/x', 'https://user@github.com/x', 'https://github.com:444/x', 'javascript:alert(1)', 'intent://x', 'file:///sdcard/a.apk', 'not a url'])
      expect(isOfficialUrl(bad)).toBe(false);
  });
  it('the Android plugin allows the same hosts', () => {
    for (const h of ALLOWED_OPEN_HOSTS) expect(deviceJava).toContain(`"${h}"`);
  });
});
