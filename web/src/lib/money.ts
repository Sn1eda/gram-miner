export { formatGram, formatGramAmount, formatGramLive, formatGramRate } from '../shared/units';

const NANO = 1_000_000_000n;
const BP_ONE = 10_000;

const THIN_SPACE = ' ';

const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);

export const minBig = (a: bigint, b: bigint): bigint => (a < b ? a : b);
export const maxBig = (a: bigint, b: bigint): bigint => (a > b ? a : b);

function formatNano(value: bigint, maxFraction: number): string {
  const whole = group((value / NANO).toString());
  const fraction = (value % NANO).toString().padStart(9, '0').slice(0, maxFraction).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

export const formatTon = (nanoTon: bigint, maxFraction = 3): string => formatNano(nanoTon, maxFraction);

export const formatGramShort = (ng: bigint): string => formatNano(ng, 4);

function decimalBp(bp: number, scale: number): string {
  const whole = Math.trunc(bp / scale);
  const fraction = String(Math.abs(bp % scale)).padStart(String(scale).length - 1, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

export const formatMult = (bp: number): string => `×${decimalBp(bp, BP_ONE)}`;

export const formatPercent = (bp: number): string => `${decimalBp(bp, 100)}%`;

export function ratio(part: bigint, whole: bigint): number {
  if (whole <= 0n) return 0;
  const clamped = minBig(maxBig(part, 0n), whole);
  return Number((clamped * 10_000n) / whole) / 10_000;
}
