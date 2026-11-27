export const $ = (id) => document.getElementById(id);

export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function setText(element, text) {
  const value = String(text);
  if (element && element.textContent !== value) element.textContent = value;
}

let toastTimer = null;

export function toast(message, tone = 'info', timeout = 2800) {
  const element = $('toast');
  if (!element || !message) return;
  setText(element.querySelector('.toast-text'), message);
  element.dataset.tone = tone;
  element.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('is-visible'), timeout);
}

export async function withLoading(button, task) {
  if (!button || button.classList.contains('is-loading')) return undefined;
  button.classList.add('is-loading');
  button.setAttribute('aria-busy', 'true');
  try {
    return await task();
  } finally {
    button.classList.remove('is-loading');
    button.removeAttribute('aria-busy');
  }
}

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function animateNumber(element, from, to, format, duration = 700) {
  if (!element) return;
  if (reducedMotion || from === to) {
    setText(element, format(to));
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    setText(element, format(from + (to - from) * eased));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function pulseClass(element, className, duration = 900) {
  if (!element) return;
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  setTimeout(() => element.classList.remove(className), duration);
}
