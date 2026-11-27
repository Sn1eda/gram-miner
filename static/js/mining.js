import { toNumber } from './format.js';

const PERIOD_SECONDS = 86400;

export class MiningClock {
  constructor() {
    this.base = 0;
    this.syncedAt = performance.now();
    this.active = false;
    this.daily = 0.8;
  }

  sync(state) {
    this.base = toNumber(state.pending_gram);
    this.syncedAt = performance.now();
    this.active = Boolean(state.mining_started);
    this.daily = toNumber(state.daily_rate) || this.daily;
  }

  get perSecond() {
    return this.daily / PERIOD_SECONDS;
  }

  pending(now = performance.now()) {
    if (!this.active) return 0;
    const elapsed = Math.max(0, (now - this.syncedAt) / 1000);
    return Math.min(this.daily, this.base + elapsed * this.perSecond);
  }
}
