import { useTonConnectUI } from '@tonconnect/ui-react';
import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic } from '../../lib/telegram';
import { refreshState, serverNow } from '../../state/game';
import { toast } from '../../state/toast';

const RETRY_MS = 30_000;
const REFRESH_MARGIN_MS = 60_000;

const isNetwork = (chain: string): chain is '-239' | '-3' => chain === '-239' || chain === '-3';

export function useTonProof(): void {
  const [tonConnectUI] = useTonConnectUI();
  const { t } = useI18n();

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => void preparePayload(), delay);
    };

    async function preparePayload(): Promise<void> {
      if (disposed || tonConnectUI.connected) return;
      tonConnectUI.setConnectRequestParameters({ state: 'loading' });
      try {
        const { payload, expiresAt } = await endpoints.connectPayload();
        if (disposed) return;
        tonConnectUI.setConnectRequestParameters({ state: 'ready', value: { tonProof: payload } });
        schedule(Math.max(RETRY_MS, Date.parse(expiresAt) - serverNow() - REFRESH_MARGIN_MS));
      } catch {
        if (disposed) return;
        tonConnectUI.setConnectRequestParameters(null);
        schedule(RETRY_MS);
      }
    }

    void tonConnectUI.connectionRestored.then(() => preparePayload());

    const unsubscribe = tonConnectUI.onStatusChange(async (wallet) => {
      if (!wallet) {
        void preparePayload();
        return;
      }
      const reply = wallet.connectItems?.tonProof;
      if (!reply || !('proof' in reply) || !isNetwork(wallet.account.chain)) return;
      try {
        await endpoints.connect({
          address: wallet.account.address,
          network: wallet.account.chain,
          publicKey: wallet.account.publicKey,
          proof: { ...reply.proof, stateInit: wallet.account.walletStateInit },
        });
        await refreshState();
        haptic.success();
        toast(t('toast.walletVerified'), 'success');
      } catch (error) {
        haptic.error();
        toast(errorText(error, t), 'error');
        await tonConnectUI.disconnect();
      }
    });

    return () => {
      disposed = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [tonConnectUI, t]);
}
