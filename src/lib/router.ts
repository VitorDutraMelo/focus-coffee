import { useEffect, useState } from 'react';

// Tiny hash router: works on any static host (GitHub Pages / Cloudflare Pages) and offline.
export type Route = 'home' | 'tasks' | 'focus' | 'shop' | 'profile' | 'settings' | 'goals' | 'missions' | 'customize' | 'stats' | 'premium';
const ROUTES: Route[] = ['home', 'tasks', 'focus', 'shop', 'profile', 'settings', 'goals', 'missions', 'customize', 'stats', 'premium'];

export interface Location {
  route: Route;
  params: URLSearchParams;
}

export function parseHash(hash: string): Location {
  const clean = hash.replace(/^#\/?/, '');
  const [path, query = ''] = clean.split('?');
  const route = (ROUTES as string[]).includes(path) ? (path as Route) : 'home';
  return { route, params: new URLSearchParams(query) };
}

export function navigate(route: Route, params?: Record<string, string>): void {
  const q = params ? `?${new URLSearchParams(params).toString()}` : '';
  const next = `#/${route}${q}`;
  if (window.location.hash !== next) window.location.hash = next;
  window.scrollTo({ top: 0 });
}

export function useLocation(): Location {
  const [loc, setLoc] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setLoc(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return loc;
}
