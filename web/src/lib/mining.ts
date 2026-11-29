import type { MiningDto } from '../shared/contracts';
import { minBig } from './money';

const MAX_ELAPSED_MS = 3_600_000n;
const BP_ONE = 10_000n;

/** Mirrors `rateNg` from @gram/core: ⌊⌊base · difficulty / 10000⌋ · mult / 10000⌋ nGRAM/s. */
export function effectiveRate(baseNg: bigint, difficultyBp: number, multBp: number): bigint {
  return (((baseNg * BigInt(difficultyBp)) / BP_ONE) * BigInt(multBp)) / BP_ONE;
}

export interface MiningSnapshot {
  pendingNg: bigint;
  rateNg: bigint;
  capNg: bigint;
  lastTickMs: number;
}

export function snapshot(mining: MiningDto): MiningSnapshot {
  return {
    pendingNg: BigInt(mining.pendingNg),
    rateNg: BigInt(mining.rateNg),
    capNg: BigInt(mining.capNg),
    lastTickMs: Date.parse(mining.lastTickAt),
  };
}

export function projectPending(mining: MiningSnapshot, nowMs: number): bigint {
  const elapsed = minBig(BigInt(Math.max(0, Math.floor(nowMs - mining.lastTickMs))), MAX_ELAPSED_MS);
  return minBig(mining.pendingNg + (mining.rateNg * elapsed) / 1000n, mining.capNg);
}

export function msUntilFull(mining: MiningSnapshot, pendingNg: bigint): number | null {
  if (mining.rateNg <= 0n) return null;
  const missing = mining.capNg - pendingNg;
  if (missing <= 0n) return 0;
  return Number((missing * 1000n + mining.rateNg - 1n) / mining.rateNg);
}
