type HapticImpact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type HapticNotification = 'error' | 'success' | 'warning';
export type InvoiceOutcome = 'paid' | 'cancelled' | 'failed' | 'pending';

interface TelegramUser {
  id: number;
  first_name?: string;
  language_code?: string;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe: { user?: TelegramUser; start_param?: string };
  isVersionAtLeast(version: string): boolean;
  ready(): void;
  expand(): void;
  setBackgroundColor(color: string): void;
  setHeaderColor(color: string): void;
  setBottomBarColor(color: string): void;
  disableVerticalSwipes(): void;
  openLink(url: string): void;
  openTelegramLink(url: string): void;
  openInvoice(url: string, callback: (status: InvoiceOutcome) => void): void;
  showAlert(message: string, callback?: () => void): void;
  HapticFeedback: {
    impactOccurred(style: HapticImpact): void;
    notificationOccurred(type: HapticNotification): void;
    selectionChanged(): void;
  };
  BackButton: {
    show(): void;
    hide(): void;
    onClick(callback: () => void): void;
    offClick(callback: () => void): void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const webApp = window.Telegram?.WebApp ?? null;
const BRAND_COLOR = '#0d1218';

const supports = (version: string): boolean => Boolean(webApp?.isVersionAtLeast(version));

function safely(fn: () => void): void {
  try {
    fn();
  } catch (error) {
    console.debug('[telegram]', error);
  }
}

export function initTelegram(): void {
  if (!webApp) return;
  webApp.ready();
  webApp.expand();
  safely(() => {
    if (supports('6.1')) webApp.setBackgroundColor(BRAND_COLOR);
    if (supports('6.9')) webApp.setHeaderColor(BRAND_COLOR);
    if (supports('7.10')) webApp.setBottomBarColor(BRAND_COLOR);
    if (supports('7.7')) webApp.disableVerticalSwipes();
  });
}

export const initData = (): string => webApp?.initData ?? '';

export const insideTelegram = (): boolean => initData() !== '';

export const telegramUser = (): TelegramUser | null => webApp?.initDataUnsafe.user ?? null;

const feedback = (fn: (haptic: TelegramWebApp['HapticFeedback']) => void) => () => {
  if (webApp && supports('6.1')) safely(() => fn(webApp.HapticFeedback));
};

export const haptic = {
  tap: feedback((h) => h.impactOccurred('light')),
  soft: feedback((h) => h.impactOccurred('soft')),
  heavy: feedback((h) => h.impactOccurred('heavy')),
  select: feedback((h) => h.selectionChanged()),
  success: feedback((h) => h.notificationOccurred('success')),
  error: feedback((h) => h.notificationOccurred('error')),
  warning: feedback((h) => h.notificationOccurred('warning')),
};

export function openLink(url: string): void {
  if (!url) return;
  if (webApp && insideTelegram() && url.startsWith('https://t.me/')) webApp.openTelegramLink(url);
  else if (webApp && insideTelegram()) webApp.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

export function shareLink(url: string, text: string): void {
  openLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
}

export function showAlert(message: string): Promise<void> {
  return new Promise((resolve) => {
    if (webApp && insideTelegram() && supports('6.2')) {
      try {
        webApp.showAlert(message, () => resolve());
        return;
      } catch (error) {
        console.debug('[telegram]', error);
      }
    }
    window.alert(message);
    resolve();
  });
}

export function openInvoice(url: string): Promise<InvoiceOutcome> {
  if (!webApp || !insideTelegram() || !supports('6.1')) {
    window.open(url, '_blank', 'noopener');
    return Promise.resolve('pending');
  }
  return new Promise((resolve) => webApp.openInvoice(url, resolve));
}

export const backButton = {
  show(handler: () => void): void {
    if (!webApp || !supports('6.1')) return;
    safely(() => {
      webApp.BackButton.offClick(handler);
      webApp.BackButton.onClick(handler);
      webApp.BackButton.show();
    });
  },
  hide(handler: () => void): void {
    if (!webApp || !supports('6.1')) return;
    safely(() => {
      webApp.BackButton.offClick(handler);
      webApp.BackButton.hide();
    });
  },
};
