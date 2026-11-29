import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { telegramUser } from '../lib/telegram';
import { prefs, setLocalePref, type Locale } from '../state/prefs';
import { useStore } from '../state/store';
import { en, type MessageKey, type Messages } from './en';
import { uk } from './uk';

export type { MessageKey } from './en';
export type Params = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: Params) => string;

export const LOCALES: readonly Locale[] = ['en', 'uk'];
const DICTIONARIES: Record<Locale, Messages> = { en, uk };

function normalize(code: string | null | undefined): Locale | null {
  const base = String(code ?? '').toLowerCase().split('-')[0];
  return LOCALES.find((locale) => locale === base) ?? null;
}

function detectLocale(): Locale {
  return (
    normalize(new URLSearchParams(location.search).get('lang')) ??
    normalize(telegramUser()?.language_code) ??
    normalize(navigator.language) ??
    'en'
  );
}

export function createTranslate(locale: Locale): Translate {
  const messages = DICTIONARIES[locale];
  return (key, params) => messages[key].replace(/\{(\w+)\}/g, (match, name: string) => String(params?.[name] ?? match));
}

interface I18n {
  locale: Locale;
  t: Translate;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const preferred = useStore(prefs, (state) => state.locale);
  const locale = useMemo(() => preferred ?? detectLocale(), [preferred]);
  const value = useMemo<I18n>(() => ({ locale, t: createTranslate(locale), setLocale: setLocalePref }), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}
