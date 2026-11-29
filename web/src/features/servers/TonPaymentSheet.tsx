import { useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { useCountdownText } from '../../components/Countdown';
import { Note } from '../../components/Note';
import { Sheet } from '../../components/Sheet';
import { useLatest } from '../../hooks/useLatest';
import { useI18n, type MessageKey } from '../../i18n';
import { formatTon } from '../../lib/money';
import { haptic, openLink } from '../../lib/telegram';
import type { InvoiceStatus, TonInvoiceResult } from '../../shared/contracts';
import { refreshState } from '../../state/game';
import { toast } from '../../state/toast';
import { pollInvoice } from './invoices';
import type { TierId } from './usePurchase';

const TON_POLL_MS = 30 * 60_000;

const STATUS_TEXT: Record<InvoiceStatus['state'], MessageKey> = {
  NEW: 'payment.waiting',
  CONFIRMING: 'payment.confirming',
  PAID: 'payment.done',
  EXPIRED: 'payment.expired',
  REFUNDED: 'payment.failed',
};

const shorten = (address: string): string => `${address.slice(0, 6)}…${address.slice(-6)}`;

interface TonPaymentSheetProps {
  tier: TierId;
  invoice: TonInvoiceResult;
  onClose: () => void;
}

export function TonPaymentSheet({ tier, invoice, onClose }: TonPaymentSheetProps) {
  const { t } = useI18n();
  const [tonConnectUI] = useTonConnectUI();
  const wallet = useTonWallet();
  const [status, setStatus] = useState<InvoiceStatus['state']>('NEW');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const expiresIn = useCountdownText(invoice.expiresAt);
  const latest = useLatest({ t, onClose });

  useEffect(() => {
    const controller = new AbortController();
    void pollInvoice(invoice.invoiceId, {
      timeoutMs: TON_POLL_MS,
      signal: controller.signal,
      onUpdate: (update) => setStatus(update.state),
    }).then(async (final) => {
      if (final?.state !== 'PAID' || controller.signal.aborted) return;
      await refreshState();
      haptic.success();
      toast(latest.current.t('payment.done', { tier }), 'success');
      latest.current.onClose();
    });
    return () => controller.abort();
  }, [invoice.invoiceId, tier, latest]);

  async function payWithWallet() {
    if (!wallet) {
      await tonConnectUI.openModal();
      return;
    }
    setSending(true);
    try {
      await tonConnectUI.sendTransaction({
        validUntil: invoice.validUntil,
        messages: [{ address: invoice.receiver, amount: invoice.amountNanoTon, payload: invoice.payload }],
      });
      setSent(true);
      haptic.success();
    } catch {
      haptic.warning();
      toast(t('ton.rejected'), 'error');
    } finally {
      setSending(false);
    }
  }

  const open = status === 'NEW';

  return (
    <Sheet title={t('ton.title')} onClose={onClose}>
      <div className="list">
        <div className="list-row">
          <span>{t('ton.amount')}</span>
          <b className="num">{formatTon(BigInt(invoice.amountNanoTon), 9)} TON</b>
        </div>
        <div className="list-row">
          <span>{t('ton.receiver')}</span>
          <b className="mono">{shorten(invoice.receiver)}</b>
        </div>
        <div className="list-row">
          <span>{t('ton.memo')}</span>
          <b className="mono">{invoice.memo}</b>
        </div>
      </div>
      <p className="caption">{t('ton.memoHint')}</p>
      <p className="payment-status" data-state={status} role="status">
        {sent && open ? t('ton.sent') : t(STATUS_TEXT[status], { tier })}
      </p>
      <div className="stack">
        <Button variant="primary" icon="wallet" loading={sending} disabled={!open} onClick={payWithWallet}>
          {wallet ? t('ton.payWallet') : t('ton.connect')}
        </Button>
        <Button icon="out" disabled={!open} onClick={() => openLink(invoice.deeplink)}>
          {t('ton.tonkeeper')}
        </Button>
      </div>
      {open && <Note>{t('ton.expires', { time: expiresIn })}</Note>}
    </Sheet>
  );
}
