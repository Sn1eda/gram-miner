import { telegramUser } from './telegram.js';

export const LOCALES = ['en', 'uk'];
const DEFAULT_LOCALE = 'en';

let locale = DEFAULT_LOCALE;
let messages = {};
let vars = {};

function normalize(code) {
  const base = String(code || '').toLowerCase().split('-')[0];
  return LOCALES.includes(base) ? base : null;
}

export function detectLocale() {
  const override = new URLSearchParams(location.search).get('lang');
  return normalize(override) || normalize(telegramUser()?.language_code) || normalize(navigator.language) || DEFAULT_LOCALE;
}

export async function loadLocale(code) {
  locale = normalize(code) || DEFAULT_LOCALE;
  try {
    const response = await fetch(`/static/i18n/${locale}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    messages = await response.json();
  } catch (error) {
    console.warn('[i18n] falling back to built-in text', error);
    messages = {};
  }
  document.documentElement.lang = locale;
  return locale;
}

export function has(key) {
  return Object.prototype.hasOwnProperty.call(messages, key);
}

export function t(key, params = vars) {
  const template = messages[key];
  if (template === undefined) return undefined;
  return template.replace(/\{(\w+)\}/g, (match, name) => (params[name] ?? match));
}

export function setVars(next) {
  const merged = { ...vars, ...next };
  const changed = Object.keys(merged).some((name) => merged[name] !== vars[name]);
  vars = merged;
  return changed;
}

export function translate(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    const text = t(element.dataset.i18n);
    if (text !== undefined && element.textContent !== text) element.textContent = text;
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    const text = t(element.dataset.i18nPlaceholder);
    if (text !== undefined) element.placeholder = text;
  });
  root.querySelectorAll('[data-i18n-label]').forEach((element) => {
    const text = t(element.dataset.i18nLabel);
    if (text !== undefined) element.setAttribute('aria-label', text);
  });
}
