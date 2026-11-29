// generated from gram-miner-backend/packages/core/src/units.ts — run `pnpm sync:contracts`, do not edit
/*
 * GRAM is the game's currency, stored as BIGINT nano-GRAM (the `…Ng` fields): 1 GRAM = 10⁹ nGRAM,
 * the same precision as nanoTON. Formatting always rounds down so the UI never overstates a balance.
 * Pure and dependency-free: the web app vendors this file verbatim (pnpm sync:contracts).
 */

export const NG_PER_GRAM = 1_000_000_000n;
export const GRAM_SYMBOL = 'GRAM';

export type UnitLocale = 'uk' | 'en';

const PER_SECOND: Record<UnitLocale, string> = { uk: '/с', en: '/s' };
const ONE_GRAM = NG_PER_GRAM;
const THOUSAND_GRAM = 1_000n * NG_PER_GRAM;
const MILLION_GRAM = 1_000_000n * NG_PER_GRAM;

const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function withDecimals(ng: bigint, decimals: number): string {
  const sign = ng < 0n ? '-' : '';
  const abs = ng < 0n ? -ng : ng;
  const whole = group((abs / NG_PER_GRAM).toString());
  if (decimals === 0) return `${sign}${whole}`;
  const fraction = (abs % NG_PER_GRAM).toString().padStart(9, '0').slice(0, decimals);
  return `${sign}${whole}.${fraction}`;
}

/** Number only: 6 decimals below 1 GRAM, 4 below 1 000, 2 below 1 000 000, whole GRAM above. */
export function formatGramAmount(ng: bigint): string {
  const abs = ng < 0n ? -ng : ng;
  if (abs < ONE_GRAM) return withDecimals(ng, 6);
  if (abs < THOUSAND_GRAM) return withDecimals(ng, 4);
  if (abs < MILLION_GRAM) return withDecimals(ng, 2);
  return withDecimals(ng, 0);
}

/**
 * Live counters (storage filling up in real time): always LIVE_DECIMALS digits, truncated, so the
 * tail keeps ticking at any balance: «1.9196000», «4 198.1234567».
 */
export const LIVE_DECIMALS = 7;

export function formatGramLive(ng: bigint): string {
  return withDecimals(ng, LIVE_DECIMALS);
}

/** «22.5000 GRAM» — for plain-text contexts (toasts, bot messages). The UI pairs the number with the coin icon. */
export function formatGram(ng: bigint): string {
  return `${formatGramAmount(ng)} ${GRAM_SYMBOL}`;
}

/** Per-second speed is tiny, so it always keeps six decimals: «0.000027 GRAM/с». */
export function formatGramRate(ngPerSecond: bigint, locale: UnitLocale = 'uk'): string {
  return `${withDecimals(ngPerSecond, 6)} ${GRAM_SYMBOL}${PER_SECOND[locale]}`;
}
