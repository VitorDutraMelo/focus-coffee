// Official addresses (V1.2.1). The app only ever opens or downloads from these.
export const DOWNLOADS_REPO = 'VitorDutraMelo/focus-coffee-downloads';
export const DOWNLOADS_PAGE = `https://github.com/${DOWNLOADS_REPO}`;
export const RELEASES_API = `https://api.github.com/repos/${DOWNLOADS_REPO}/releases?per_page=15`;
export const RELEASE_ASSET_PREFIX = `https://github.com/${DOWNLOADS_REPO}/releases/download/`;
export const RELEASE_PAGE_PREFIX = `https://github.com/${DOWNLOADS_REPO}/releases/tag/`;
export const SUPPORT_URL = `https://github.com/${DOWNLOADS_REPO}/issues/new/choose`;
export const OFFICIAL_WEB = 'https://focus-coffee.vitordutra1125.workers.dev';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.focuscoffee.app';

/** Hosts the app may open in the system browser (mirrored in DevicePlugin.java). */
export const ALLOWED_OPEN_HOSTS = ['github.com', 'focus-coffee.vitordutra1125.workers.dev', 'play.google.com'];

export function isOfficialUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ALLOWED_OPEN_HOSTS.includes(u.hostname) && !u.username && !u.password && !u.port;
  } catch {
    return false;
  }
}
