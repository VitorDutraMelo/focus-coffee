import { createContext, useContext, useMemo, type ReactNode } from 'react';
import en, { type Dictionary } from './en-GB';
import pt from './pt-BR';
import type { Locale } from '../domain/types';

export const DICTIONARIES: Record<Locale, Dictionary> = { 'en-GB': en, 'pt-BR': pt };
export const LOCALES: Locale[] = ['pt-BR', 'en-GB'];

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
type Paths<T> = T extends string ? never : { [K in keyof T & string]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T & string];
export type TKey = Paths<Dictionary>;
export type Params = Record<string, string | number>;

export function translate(locale: Locale, key: TKey, params?: Params): string {
  let node: unknown = DICTIONARIES[locale];
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part];
  let text = typeof node === 'string' ? node : key;
  if (params) for (const [k, v] of Object.entries(params)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

/** Best guess for first launch: Portuguese for pt-* browsers, British English otherwise. */
export function detectLocale(): Locale {
  const langs = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  return langs.some((l) => l?.toLowerCase().startsWith('pt')) ? 'pt-BR' : 'en-GB';
}

interface I18nValue {
  locale: Locale;
  t: (key: TKey, params?: Params) => string;
  formatDate: (ts: number | string, opts?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (n: number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nValue>(() => {
    const nf = new Intl.NumberFormat(locale);
    return {
      locale,
      t: (key, params) => translate(locale, key, params),
      formatNumber: (n) => nf.format(n),
      formatDate: (ts, opts = { day: 'numeric', month: 'short' }) => {
        // Date-only strings (YYYY-MM-DD) are local dates, not UTC midnight.
        const d = typeof ts === 'string' ? new Date(`${ts}T00:00:00`) : new Date(ts);
        return new Intl.DateTimeFormat(locale, opts).format(d);
      },
    };
  }, [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const v = useContext(I18nContext);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
