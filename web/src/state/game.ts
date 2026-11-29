import { ApiError } from '../lib/api';
import { endpoints } from '../lib/endpoints';
import type { CollectResult, ReferralsDto, StarterClaimResult, StateDto, TapResult } from '../shared/contracts';
import { createStore } from './store';

interface GameState {
  state: StateDto | null;
  referrals: ReferralsDto | null;
  offsetMs: number;
  error: ApiError | null;
}

export const game = createStore<GameState>({ state: null, referrals: null, offsetMs: 0, error: null });

export const serverNow = (): number => Date.now() + game.get().offsetMs;

const asApiError = (error: unknown): ApiError =>
  error instanceof ApiError ? error : new ApiError('INTERNAL', String(error), 0);

export async function refreshState(): Promise<StateDto | null> {
  const sentAt = Date.now();
  try {
    const state = await endpoints.state();
    const receivedAt = Date.now();
    const offsetMs = Date.parse(state.serverTime) - (sentAt + receivedAt) / 2;
    game.set((current) => ({ ...current, state, offsetMs, error: null }));
    return state;
  } catch (error) {
    game.set((current) => ({ ...current, error: asApiError(error) }));
    return null;
  }
}

export async function refreshReferrals(): Promise<void> {
  try {
    const referrals = await endpoints.referrals();
    game.set((current) => ({ ...current, referrals }));
  } catch (error) {
    game.set((current) => ({ ...current, error: asApiError(error) }));
  }
}

export function applyCollect(result: CollectResult): void {
  game.set((current) =>
    current.state ? { ...current, state: { ...current.state, mining: result.mining } } : current,
  );
}

export function applyTap(result: TapResult): void {
  game.set((current) => {
    if (!current.state) return current;
    const { pendingNg, capNg, lastTickAt, tap } = result;
    return { ...current, state: { ...current.state, mining: { ...current.state.mining, pendingNg, capNg, lastTickAt }, tap } };
  });
}

export function applyStarter(result: StarterClaimResult): void {
  game.set((current) =>
    current.state
      ? { ...current, state: { ...current.state, starter: result.starter, channel: result.channel, mining: result.mining } }
      : current,
  );
}

export function applyBanked(bankedNg: string): void {
  game.set((current) =>
    current.state
      ? { ...current, state: { ...current.state, mining: { ...current.state.mining, bankedNg } } }
      : current,
  );
}

const REFRESH_MS = 15_000;
const REFERRALS_EVERY = 2;

export function startPolling(): () => void {
  let tick = 0;
  const refresh = () => {
    if (document.hidden) return;
    void refreshState();
    if (game.get().referrals && tick++ % REFERRALS_EVERY === 0) void refreshReferrals();
  };
  refresh();
  const timer = setInterval(refresh, REFRESH_MS);
  const onVisibility = () => {
    if (!document.hidden) refresh();
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
