import { randomInt, weightedPick } from '../../lib/random';

export const REEL_CELLS = 46;
export const STOP_INDEX = 40;
export const SPIN_MS = 2500;

export interface Odds {
  weight: number;
  multBp: number;
}

/**
 * Every filler cell, including the stop cell's neighbours, is drawn from the published odds;
 * only the stop cell carries the server result. Nothing is arranged around it.
 */
export function buildStrip(odds: readonly Odds[], resultBp: number): number[] {
  const distribution = odds.map((outcome) => ({ weight: outcome.weight, value: outcome.multBp }));
  return Array.from({ length: REEL_CELLS }, (_, index) => (index === STOP_INDEX ? resultBp : weightedPick(distribution)));
}

export const landingJitter = (): number => (randomInt(601) - 300) / 1000;

export const decelerate = (progress: number): number => 1 - (1 - progress) ** 4;

export type CellTone = 'low' | 'base' | 'good' | 'great' | 'top';

export function cellTone(multBp: number): CellTone {
  if (multBp >= 100_000) return 'top';
  if (multBp >= 40_000) return 'great';
  if (multBp >= 20_000) return 'good';
  if (multBp >= 10_000) return 'base';
  return 'low';
}
