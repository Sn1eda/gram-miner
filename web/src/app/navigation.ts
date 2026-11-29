import { haptic } from '../lib/telegram';
import { createStore } from '../state/store';

export const VIEWS = ['wallet', 'friends', 'home', 'servers', 'more'] as const;
export type View = (typeof VIEWS)[number];

const isView = (value: string | null): value is View => VIEWS.some((view) => view === value);

const requested = new URLSearchParams(location.search).get('view');

export const navigation = createStore<View>(isView(requested) ? requested : 'home');

export function navigate(view: View): void {
  if (navigation.get() === view) return;
  navigation.set(view);
  haptic.select();
  window.scrollTo({ top: 0 });
}

export const goHome = (): void => navigate('home');
