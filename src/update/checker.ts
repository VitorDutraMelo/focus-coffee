// Update check for the test APKs distributed through the public downloads repository.
// Reads GitHub's public Releases API (no credentials), never downloads or installs anything:
// "Update now" opens the official download address in the browser and Android's installer
// asks the user. Google Play / App Store / web builds never use this.
import { compareVersions, formatVersion, parseVersion } from './version';
import { RELEASE_ASSET_PREFIX, RELEASE_PAGE_PREFIX, RELEASES_API } from './official';

export interface GithubAsset {
  name: string;
  browser_download_url: string;
  size: number;
  content_type?: string;
}
export interface GithubRelease {
  tag_name: string;
  name?: string | null;
  body?: string | null;
  draft: boolean;
  prerelease: boolean;
  html_url?: string;
  published_at?: string | null;
  assets: GithubAsset[];
}

export interface AvailableUpdate {
  version: string;
  beta: boolean;
  notes: string;
  /** Official APK address (github.com/…/releases/download/…). */
  apkUrl: string;
  pageUrl: string;
  publishedAt: string | null;
}

export type CheckResult = { status: 'update'; update: AvailableUpdate } | { status: 'none' } | { status: 'error'; reason: 'network' | 'rate' | 'invalid' };

const MIN_APK = 1_000_000;
const MAX_APK = 200_000_000;

/** The test APK of a version: same app id (.debug) and test key as the installed one. */
export const apkNameFor = (version: string) => `focus-coffee-${version}-debug.apk`;

/** Plain text release notes, in the user's language when the notes have a section per language. */
export function cleanNotes(body: string | null | undefined, locale: string): string {
  let text = (body ?? '').replace(/\r/g, '');
  const sections = [...text.matchAll(/^##\s*(pt-BR|en-GB)\s*$/gim)];
  if (sections.length) {
    const i = sections.findIndex((s) => s[1].toLowerCase() === locale.toLowerCase());
    const pick = i >= 0 ? i : sections.findIndex((s) => s[1] === 'en-GB');
    if (pick >= 0) {
      const start = sections[pick].index! + sections[pick][0].length;
      const end = sections[pick + 1]?.index ?? text.length;
      text = text.slice(start, end);
    }
  }
  text = text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text.length > 1200 ? `${text.slice(0, 1199)}…` : text;
}

/** Pure choice of the newest compatible release (unit-tested). Never returns an older or equal version. */
export function pickUpdate(releases: GithubRelease[], installed: string, opts: { acceptBeta: boolean; locale: string }): AvailableUpdate | null {
  const current = parseVersion(installed);
  if (!current) return null;
  let best: { v: NonNullable<ReturnType<typeof parseVersion>>; u: AvailableUpdate } | null = null;
  for (const r of releases) {
    if (!r || r.draft || typeof r.tag_name !== 'string') continue;
    const v = parseVersion(r.tag_name);
    if (!v) continue;
    const beta = r.prerelease || v.pre !== '';
    if (beta && !opts.acceptBeta) continue;
    if (compareVersions(v, current) <= 0) continue;
    const version = formatVersion(v);
    const asset = (r.assets ?? []).find((a) => a.name === apkNameFor(version));
    if (!asset || asset.size < MIN_APK || asset.size > MAX_APK) continue;
    if (!asset.browser_download_url.startsWith(`${RELEASE_ASSET_PREFIX}${r.tag_name}/`)) continue;
    const u: AvailableUpdate = {
      version,
      beta,
      notes: cleanNotes(r.body, opts.locale),
      apkUrl: asset.browser_download_url,
      pageUrl: `${RELEASE_PAGE_PREFIX}${r.tag_name}`,
      publishedAt: r.published_at ?? null,
    };
    if (!best || compareVersions(v, best.v) > 0) best = { v, u };
  }
  return best?.u ?? null;
}

export async function checkForUpdate(installed: string, opts: { acceptBeta: boolean; locale: string }, fetcher: typeof fetch = fetch, timeoutMs = 10_000): Promise<CheckResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetcher(RELEASES_API, { headers: { accept: 'application/vnd.github+json' }, signal: ctrl.signal, credentials: 'omit' });
    if (res.status === 403 || res.status === 429) return { status: 'error', reason: 'rate' };
    if (res.status === 404) return { status: 'none' }; // repository not published yet
    if (!res.ok) return { status: 'error', reason: 'network' };
    const data: unknown = await res.json();
    if (!Array.isArray(data)) return { status: 'error', reason: 'invalid' };
    const update = pickUpdate(data as GithubRelease[], installed, opts);
    return update ? { status: 'update', update } : { status: 'none' };
  } catch {
    return { status: 'error', reason: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

/* --------------------------- when to ask automatically --------------------------- */
export const AUTO_CHECK_EVERY_MS = 12 * 3_600_000;

export interface UpdatePrefs {
  lastCheck: number;
  /** "Later" on this version: not offered automatically again (a newer one will be). */
  dismissed: string | null;
}

export function shouldAutoCheck(p: UpdatePrefs, now: number): boolean {
  return now - p.lastCheck >= AUTO_CHECK_EVERY_MS || now < p.lastCheck;
}

export function shouldOffer(u: AvailableUpdate, p: UpdatePrefs): boolean {
  return p.dismissed !== u.version;
}

const KEY = 'fc-update';
export function loadUpdatePrefs(): UpdatePrefs {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<UpdatePrefs>;
    return { lastCheck: Number(x.lastCheck) || 0, dismissed: typeof x.dismissed === 'string' ? x.dismissed : null };
  } catch {
    return { lastCheck: 0, dismissed: null };
  }
}
export function saveUpdatePrefs(p: UpdatePrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* best effort */
  }
}
