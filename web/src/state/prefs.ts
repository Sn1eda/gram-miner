import { createStore } from './store';

export type Locale = 'en' | 'uk';

interface Prefs {
  sound: boolean;
  locale: Locale | null;
}

const KEY = 'gram-miner.prefs';

function load(): Prefs {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    return {
      sound: parsed.sound !== false,
      locale: parsed.locale === 'en' || parsed.locale === 'uk' ? parsed.locale : null,
    };
  } catch {
    return { sound: true, locale: null };
  }
}

export const prefs = createStore<Prefs>(load());

prefs.subscribe(() => {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs.get()));
  } catch {
    /* storage unavailable: keep the in-memory preference */
  }
});

export const setSound = (sound: boolean): void => prefs.set((current) => ({ ...current, sound }));
export const setLocalePref = (locale: Locale): void => prefs.set((current) => ({ ...current, locale }));
