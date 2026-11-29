import { useState } from 'react';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic } from '../../lib/telegram';
import { applyStarter } from '../../state/game';
import { toast } from '../../state/toast';

/** «I joined»: the server checks the channel with Telegram and starts the free server on success. */
export function useStarterClaim(onStarted?: () => void) {
  const { t } = useI18n();
  const [checking, setChecking] = useState(false);

  async function check() {
    if (checking) return;
    haptic.tap();
    setChecking(true);
    try {
      applyStarter(await endpoints.claimStarter());
      haptic.success();
      onStarted?.();
      toast(t('starter.started'), 'success');
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error');
    } finally {
      setChecking(false);
    }
  }

  return { checking, check };
}
