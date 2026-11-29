import { createStore } from './store';

const KEEP_MS = 60_000;

/** Server-confirmed taps of the last minute, for the «taps per minute» readout. */
export const tapLog = createStore<readonly number[]>([]);

export function recordTap(at: number): void {
  tapLog.set((times) => [...times.filter((time) => at - time < KEEP_MS), at]);
}

export const tapsInLastMinute = (times: readonly number[], now: number): number =>
  times.filter((time) => now - time < KEEP_MS).length;
