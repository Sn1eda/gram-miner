const webApp = window.Telegram?.WebApp ?? null;
const BRAND_COLOR = '#0d1218';

const supports = (version) => Boolean(webApp?.isVersionAtLeast?.(version));

const safely = (fn) => {
  try {
    fn();
  } catch (error) {
    console.debug('[telegram]', error);
  }
};

export function initTelegram() {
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

export const initData = () => webApp?.initData || '';

export const telegramUser = () => webApp?.initDataUnsafe?.user ?? null;

const feedback = (fn) => () => {
  if (supports('6.1')) safely(() => fn(webApp.HapticFeedback));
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

export function openLink(url) {
  if (!url) return;
  if (webApp && url.startsWith('https://t.me/')) {
    webApp.openTelegramLink(url);
  } else if (webApp) {
    webApp.openLink(url);
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

export function shareLink(url, text) {
  const target = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  openLink(target);
}

export const backButton = {
  show(handler) {
    if (!supports('6.1')) return;
    safely(() => {
      webApp.BackButton.offClick(handler);
      webApp.BackButton.onClick(handler);
      webApp.BackButton.show();
    });
  },
  hide(handler) {
    if (!supports('6.1')) return;
    safely(() => {
      webApp.BackButton.offClick(handler);
      webApp.BackButton.hide();
    });
  },
};
