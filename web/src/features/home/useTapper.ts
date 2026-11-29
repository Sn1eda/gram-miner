import { useEffect, useState } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { ApiError } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { wait } from '../../lib/time';
import type { TapResult } from '../../shared/contracts';

export interface TapOrigin {
  readonly x: number;
  readonly y: number;
}

interface TapperOptions {
  readonly cooldownMs: number;
  onTapped(result: TapResult, origin: TapOrigin): void;
  onRejected(error: unknown): void;
}

/** Presses beyond this are dropped: a long backlog would keep paying out after the finger stopped. */
const MAX_QUEUED = 3;

/**
 * Sends taps strictly one at a time and waits a full cooldown after each response before the
 * next request. The server therefore always sees taps at least `cooldownMs` apart, whatever the
 * network jitter, and honest play never meets TAP_COOLDOWN.
 */
class TapQueue {
  private readonly pending: TapOrigin[] = [];
  private busy = false;
  private readyAt = 0;
  private disposed = true;

  constructor(private readonly options: () => TapperOptions) {}

  readonly push = (origin: TapOrigin): void => {
    if (this.disposed || this.pending.length >= MAX_QUEUED) return;
    this.pending.push(origin);
    void this.drain();
  };

  /** Paired with dispose() in an effect, so StrictMode's mount → unmount → mount leaves it live. */
  activate(): void {
    this.disposed = false;
  }

  dispose(): void {
    this.disposed = true;
    this.pending.length = 0;
  }

  private async drain(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      for (let origin = this.pending.shift(); origin && !this.disposed; origin = this.pending.shift()) {
        const delay = this.readyAt - performance.now();
        if (delay > 0) await wait(delay);
        try {
          const result = await endpoints.tap();
          if (!this.disposed) this.options().onTapped(result, origin);
        } catch (error) {
          // A cooldown can only come from another device tapping at once: skip that press quietly.
          if (error instanceof ApiError && error.code === 'TAP_COOLDOWN') continue;
          this.pending.length = 0;
          if (!this.disposed) this.options().onRejected(error);
        } finally {
          this.readyAt = performance.now() + this.options().cooldownMs;
        }
      }
    } finally {
      this.busy = false;
    }
  }
}

export function useTapper(options: TapperOptions): (origin: TapOrigin) => void {
  const latest = useLatest(options);
  const [queue] = useState(() => new TapQueue(() => latest.current));
  useEffect(() => {
    queue.activate();
    return () => queue.dispose();
  }, [queue]);
  return queue.push;
}
