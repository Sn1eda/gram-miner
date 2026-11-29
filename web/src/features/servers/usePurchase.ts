import { useState } from 'react';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic, openInvoice, openLink } from '../../lib/telegram';
import type { BuyServerBody, TonInvoiceResult } from '../../shared/contracts';
import { applyBanked, refreshState } from '../../state/game';
import { toast } from '../../state/toast';
import { pollInvoice } from './invoices';

const STARS_POLL_MS = 60_000;
/** The player pays inside @CryptoBot and comes back; give them time before calling it slow. */
const CRYPTO_POLL_MS = 5 * 60_000;

export type TierId = BuyServerBody['tier'];
export type PaymentMethod = 'stars' | 'crypto' | 'ton' | 'gram';
export type PurchaseKey = `${TierId}:${PaymentMethod}`;

export interface TonCheckout {
  tier: TierId;
  invoice: TonInvoiceResult;
}

export function usePurchase() {
  const { t } = useI18n();
  const [busy, setBusy] = useState<PurchaseKey | null>(null);
  const [tonCheckout, setTonCheckout] = useState<TonCheckout | null>(null);

  async function run(key: PurchaseKey, task: () => Promise<void>) {
    if (busy) return;
    haptic.tap();
    setBusy(key);
    try {
      await task();
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error', 3600);
    } finally {
      setBusy(null);
    }
  }

  const buyWithStars = (tier: TierId) =>
    run(`${tier}:stars`, async () => {
      const result = await endpoints.buyServer({ tier, method: 'stars' });
      if (result.method !== 'stars') return;
      const outcome = await openInvoice(result.invoiceLink);
      if (outcome === 'cancelled') return;
      if (outcome === 'failed') {
        haptic.error();
        toast(t('payment.failed'), 'error');
        return;
      }
      toast(t('payment.pending'), 'info', 4000);
      const status = await pollInvoice(result.invoiceId, { timeoutMs: STARS_POLL_MS });
      await refreshState();
      if (status?.state === 'PAID') {
        haptic.success();
        toast(t('payment.done', { tier }), 'success');
      } else {
        toast(t('payment.slow'), 'info', 4200);
      }
    });

  const buyWithCrypto = (tier: TierId) =>
    run(`${tier}:crypto`, async () => {
      const result = await endpoints.buyServer({ tier, method: 'crypto' });
      if (result.method !== 'crypto') return;
      openLink(result.payUrl);
      toast(t('payment.cryptoOpened'), 'info', 4500);
      const status = await pollInvoice(result.invoiceId, { timeoutMs: CRYPTO_POLL_MS });
      await refreshState();
      if (status?.state === 'PAID') {
        haptic.success();
        toast(t('payment.done', { tier }), 'success');
      } else if (status?.state === 'EXPIRED') {
        toast(t('payment.expired'), 'info', 4200);
      } else {
        toast(t('payment.cryptoSlow'), 'info', 4200);
      }
    });

  const buyWithTon = (tier: TierId) =>
    run(`${tier}:ton`, async () => {
      setTonCheckout({ tier, invoice: await endpoints.tonInvoice({ tier }) });
    });

  const buyWithGram = (tier: TierId) =>
    run(`${tier}:gram`, async () => {
      const result = await endpoints.buyServer({ tier, method: 'gram' });
      if (result.method !== 'gram') return;
      applyBanked(result.bankedNg);
      await refreshState();
      haptic.success();
      toast(t('payment.done', { tier }), 'success');
    });

  const buy = (tier: TierId, method: PaymentMethod) => {
    if (method === 'stars') return buyWithStars(tier);
    if (method === 'crypto') return buyWithCrypto(tier);
    if (method === 'ton') return buyWithTon(tier);
    return buyWithGram(tier);
  };

  return { busy, tonCheckout, closeTonCheckout: () => setTonCheckout(null), buy };
}
