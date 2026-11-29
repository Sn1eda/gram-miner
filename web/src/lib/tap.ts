import type { TapDto } from '../shared/contracts';

export interface EnergyProjection {
  readonly energy: number;
  readonly max: number;
  /** Until the next point; null on a full bar. */
  readonly nextInMs: number | null;
}

/** Mirrors `regenEnergy` from @gram/core: one point per regenMs counted from energyAt. */
export function projectEnergy(tap: TapDto, nowMs: number): EnergyProjection {
  const max = tap.energyMax;
  if (tap.energy >= max) return { energy: max, max, nextInMs: null };
  const elapsed = Math.max(0, nowMs - Date.parse(tap.energyAt));
  const gained = Math.floor(elapsed / tap.regenMs);
  const energy = Math.min(max, tap.energy + gained);
  if (energy >= max) return { energy: max, max, nextInMs: null };
  return { energy, max, nextInMs: tap.regenMs - (elapsed - gained * tap.regenMs) };
}

/** The combo the next tap would build on: it lapses once comboResetMs pass without a tap. */
export function activeCombo(tap: TapDto, nowMs: number): number {
  if (!tap.lastTapAt || tap.comboBp <= 0) return 0;
  return nowMs - Date.parse(tap.lastTapAt) < tap.comboResetMs ? tap.comboBp : 0;
}
