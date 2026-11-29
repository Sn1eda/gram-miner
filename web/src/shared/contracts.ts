// generated from gram-miner-backend/packages/core/src/contracts.ts — run `pnpm sync:contracts`, do not edit
import { z } from 'zod';

/*
 * HTTP contract shared by the API and the Mini App. Pure zod, no Node imports, so the
 * web app can vendor this file verbatim (see gram-miner-main/web/scripts/sync-contracts.mjs).
 * Every amount crosses the wire as a decimal integer string: nano-GRAM (1 GRAM = 10⁹, the `…Ng` fields), nanoton for TON.
 */

export const zMoney = z.string().regex(/^\d+$/, 'Expected a non-negative integer string');
export const zIso = z.iso.datetime();
export const zTierId = z.literal([1, 2, 3, 4]);

export const ERROR_CODES = [
  'UNAUTHORIZED',
  'FORBIDDEN',
  'BANNED',
  'SLOTS_FULL',
  'INSUFFICIENT_FUNDS',
  'NOT_FOUND',
  'ALREADY_CLAIMED',
  'NOT_CLAIMABLE',
  'FEATURE_DISABLED',
  'VALIDATION',
  'RATE_LIMITED',
  'TAP_COOLDOWN',
  'NO_ENERGY',
  'NO_SERVERS',
  'STORAGE_FULL',
  'NOT_SUBSCRIBED',
  'INVALID_PROOF',
  'CONFLICT',
  'UPSTREAM',
  'INTERNAL',
] as const;
export const zErrorCode = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof zErrorCode>;

export const zErrorBody = z.object({
  error: z.object({ code: zErrorCode, message: z.string() }),
});
export type ErrorBody = z.infer<typeof zErrorBody>;

export const zFeatures = z.object({
  starsPayments: z.boolean(),
  cryptoPayments: z.boolean(),
  tonPayments: z.boolean(),
  gramShop: z.boolean(),
  jackpot: z.boolean(),
  referralRewards: z.boolean(),
  managerContact: z.boolean(),
  withdrawals: z.boolean(),
});
export type Features = z.infer<typeof zFeatures>;

export const zServerSource = z.enum(['STARS', 'CRYPTO', 'TON', 'GRAM']);
export const zInvoiceState = z.enum(['NEW', 'CONFIRMING', 'PAID', 'EXPIRED', 'REFUNDED']);
export const zRewardState = z.enum(['HOLD', 'CLAIMABLE', 'LATE', 'CLAIMED', 'EXPIRED', 'VOID']);
export type RewardStateDto = z.infer<typeof zRewardState>;

export const zTierDto = z.object({
  id: zTierId,
  baseNg: zMoney,
  priceStars: z.number().int(),
  /** USDT as a decimal string, e.g. "1.00". */
  priceUsdt: z.string().regex(/^\d+\.\d{2}$/),
  priceNanoTon: zMoney,
  priceNg: zMoney,
});

export const zRankDto = z.object({
  id: z.number().int(),
  key: z.enum(['foreman', 'engineer', 'director', 'owner']),
  name: z.string(),
  teamNg: zMoney,
  bonusBp: z.number().int(),
  slots: z.number().int(),
});

export const zServerDto = z.object({
  id: z.number().int(),
  tier: zTierId,
  source: zServerSource,
  boughtAt: zIso,
});
export type ServerDto = z.infer<typeof zServerDto>;

export const zMiningDto = z.object({
  pendingNg: zMoney,
  bankedNg: zMoney,
  rateNg: zMoney,
  capNg: zMoney,
  baseRateNg: zMoney,
  multBp: z.number().int(),
  refBonusBp: z.number().int(),
  rankBonusBp: z.number().int(),
  difficultyBp: z.number().int(),
  lastTickAt: zIso,
  fullInSeconds: z.number().int().nullable(),
  coldStart: z.boolean(),
});
export type MiningDto = z.infer<typeof zMiningDto>;

/** Tap energy is regenerated lazily: the client projects `energy` forward from `energyAt` with the same rule. */
export const zTapDto = z.object({
  energy: z.number().int(),
  energyAt: zIso,
  comboBp: z.number().int(),
  lastTapAt: zIso.nullable(),
  energyMax: z.number().int(),
  regenMs: z.number().int(),
  cooldownMs: z.number().int(),
  comboStepBp: z.number().int(),
  comboCapBp: z.number().int(),
  comboResetMs: z.number().int(),
  tapSeconds: z.number().int(),
});
export type TapDto = z.infer<typeof zTapDto>;

/**
 * Free starter server for being in the Telegram channel. `enabled` is false when no channel
 * is configured; `active` is false until claimed, while the player is out of the channel and after it expires.
 */
export const zStarterDto = z.object({
  enabled: z.boolean(),
  channelUrl: z.url().nullable(),
  member: z.boolean(),
  claimed: z.boolean(),
  active: z.boolean(),
  expired: z.boolean(),
  expiresAt: zIso.nullable(),
  durationSeconds: z.number().int(),
  rateNg: zMoney,
  dailyNg: zMoney,
});
export type StarterDto = z.infer<typeof zStarterDto>;

export const zStateDto = z.object({
  serverTime: zIso,
  user: z.object({
    id: z.number().int(),
    tgId: z.string(),
    firstName: z.string(),
    username: z.string().nullable(),
    wallet: z.string().nullable(),
    banned: z.boolean(),
    refCode: z.string(),
  }),
  mining: zMiningDto,
  tap: zTapDto,
  starter: zStarterDto,
  slots: z.object({ used: z.number().int(), limit: z.number().int(), max: z.number().int() }),
  servers: z.array(zServerDto),
  tiers: z.array(zTierDto),
  rank: z.object({
    current: zRankDto.nullable(),
    next: zRankDto.nullable(),
    teamNg: zMoney,
  }),
  referral: z.object({
    refCount: z.number().int(),
    comboBp: z.number().int(),
    comboExpiresAt: zIso.nullable(),
    claimable: z.number().int(),
    nextExpiryAt: zIso.nullable(),
  }),
  jackpot: z.object({
    amountNg: zMoney,
    nextDrawAt: zIso,
    lastWinner: z.object({ name: z.string(), amountNg: zMoney, at: zIso }).nullable(),
  }),
  withdrawal: z.object({ minNg: zMoney }),
  features: zFeatures,
});
export type StateDto = z.infer<typeof zStateDto>;

export const zCollectResult = z.object({
  collectedNg: zMoney,
  bankedNg: zMoney,
  mining: zMiningDto,
});
export type CollectResult = z.infer<typeof zCollectResult>;

export const zTapResult = z.object({
  valueNg: zMoney,
  pendingNg: zMoney,
  capNg: zMoney,
  lastTickAt: zIso,
  tap: zTapDto,
});
export type TapResult = z.infer<typeof zTapResult>;

export const zStarterClaimResult = z.object({
  starter: zStarterDto,
  mining: zMiningDto,
});
export type StarterClaimResult = z.infer<typeof zStarterClaimResult>;

export const zBuyServerBody = z.object({
  tier: zTierId,
  method: z.enum(['stars', 'crypto', 'gram']),
});
export type BuyServerBody = z.infer<typeof zBuyServerBody>;

export const zBuyServerResult = z.discriminatedUnion('method', [
  z.object({ method: z.literal('stars'), invoiceId: z.string(), invoiceLink: z.url() }),
  z.object({ method: z.literal('crypto'), invoiceId: z.string(), payUrl: z.url(), amountUsdt: z.string() }),
  z.object({ method: z.literal('gram'), server: zServerDto, bankedNg: zMoney }),
]);
export type BuyServerResult = z.infer<typeof zBuyServerResult>;

export const zTonInvoiceBody = z.object({ tier: zTierId });
export type TonInvoiceBody = z.infer<typeof zTonInvoiceBody>;

export const zTonInvoiceResult = z.object({
  invoiceId: z.string(),
  receiver: z.string(),
  amountNanoTon: zMoney,
  memo: z.string(),
  payload: z.string(),
  deeplink: z.url(),
  validUntil: z.number().int(),
  expiresAt: zIso,
});
export type TonInvoiceResult = z.infer<typeof zTonInvoiceResult>;

export const zInvoiceStatus = z.object({
  id: z.string(),
  kind: z.enum(['STARS', 'CRYPTO', 'TON']),
  tier: zTierId,
  state: zInvoiceState,
  paidAt: zIso.nullable(),
});
export type InvoiceStatus = z.infer<typeof zInvoiceStatus>;

export const zIdParams = z.object({ id: z.string().min(1).max(64) });

export const zRewardDto = z.object({
  id: z.string(),
  refereeName: z.string(),
  state: zRewardState,
  baseNg: zMoney,
  finalNg: zMoney.nullable(),
  multBp: z.number().int().nullable(),
  pity: z.boolean(),
  holdUntil: zIso,
  expiresAt: zIso.nullable(),
  claimedAt: zIso.nullable(),
  createdAt: zIso,
});
export type RewardDto = z.infer<typeof zRewardDto>;

export const zFeedItem = z.object({
  id: z.string(),
  referrerName: z.string(),
  at: zIso,
});

export const zReferralsDto = z.object({
  refCode: z.string(),
  link: z.url(),
  appLink: z.url(),
  refCount: z.number().int(),
  boxBaseNg: zMoney,
  boxMaxNg: zMoney,
  refBonusBp: z.number().int(),
  comboBp: z.number().int(),
  nextComboBp: z.number().int(),
  comboExpiresAt: zIso.nullable(),
  pityEvery: z.number().int(),
  nextIsPity: z.boolean(),
  odds: z.array(z.object({ weight: z.number().int(), multBp: z.number().int() })),
  rewards: z.array(zRewardDto),
  feed: z.array(zFeedItem),
});
export type ReferralsDto = z.infer<typeof zReferralsDto>;

export const zClaimResult = z.object({
  reward: z.object({
    id: z.string(),
    state: zRewardState,
    boxBp: z.number().int(),
    comboBp: z.number().int(),
    multBp: z.number().int(),
    pity: z.boolean(),
    late: z.boolean(),
    finalNg: zMoney,
  }),
  bankedNg: zMoney,
});
export type ClaimResult = z.infer<typeof zClaimResult>;

export const zConnectPayload = z.object({ payload: z.string(), expiresAt: zIso });

export const zConnectBody = z.object({
  address: z.string().min(48).max(70),
  network: z.enum(['-239', '-3']),
  publicKey: z.string().regex(/^[0-9a-f]{64}$/i).optional(),
  proof: z.object({
    timestamp: z.number().int().positive(),
    domain: z.object({ lengthBytes: z.number().int().positive().max(256), value: z.string().max(256) }),
    signature: z.string().max(200),
    payload: z.string().max(128),
    stateInit: z.string().max(8192).optional(),
  }),
});
export type ConnectBody = z.infer<typeof zConnectBody>;

export const zConnectResult = z.object({ wallet: z.string() });

/** Kept in step with CONTACT_NAME_MAX in const.ts (this file stays import-free for the web app). */
export const zContactBody = z.object({ name: z.string().trim().min(1).max(100) });
export type ContactBody = z.infer<typeof zContactBody>;

export const zContactResult = z.object({ id: z.number().int(), createdAt: zIso });
export type ContactResult = z.infer<typeof zContactResult>;

export const TON_ADDRESS_PATTERN = /^(?:[A-Za-z0-9_+/-]{48}|-?\d{1,3}:[0-9a-fA-F]{64})$/;

export const zWithdrawBody = z.object({ address: z.string().trim().regex(TON_ADDRESS_PATTERN) });
export type WithdrawBody = z.infer<typeof zWithdrawBody>;

export const zWithdrawResult = z.object({
  id: z.number().int(),
  amountNg: zMoney,
  bankedNg: zMoney,
  createdAt: zIso,
});
export type WithdrawResult = z.infer<typeof zWithdrawResult>;

export const API = {
  state: '/state',
  collect: '/collect',
  tap: '/tap',
  starterClaim: '/starter/claim',
  buyServer: '/servers/buy',
  tonInvoice: '/ton/invoice',
  invoice: (id: string) => `/invoices/${encodeURIComponent(id)}`,
  referrals: '/referrals',
  claim: (id: string) => `/claim/${encodeURIComponent(id)}`,
  connectPayload: '/connect/payload',
  connect: '/connect',
  contact: '/contact',
  withdraw: '/withdraw',
} as const;
