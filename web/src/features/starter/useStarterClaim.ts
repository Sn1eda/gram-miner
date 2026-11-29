import { useState } from 'react';
import { useI18n } from '../../i18n';
import { ApiError } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic } from '../../lib/telegram';
import { applyStarter, refreshState } from '../../state/game';
import { toast } from '../../state/toast';

export function useStarterClaim(onStarted?: () => void) {
  const { t } = useI18n();
  const [checking, setChecking] = useState(false);
  const [needsChannel, setNeedsChannel] = useState(false);

  async function claim() {
    if (checking) return;
    haptic.tap();
    setChecking(true);
    try {
      applyStarter(await endpoints.claimStarter());
      haptic.success();
      setNeedsChannel(false);
      onStarted?.();
      toast(t('free.started'), 'success');
    } catch (error) {
      haptic.error();
      if (error instanceof ApiError && error.code === 'NOT_SUBSCRIBED') {
        if (needsChannel) toast(t('free.notYet'), 'error');
        setNeedsChannel(true);
      } else {
        toast(errorText(error, t), 'error');
        if (error instanceof ApiError && error.code === 'CONFLICT') void refreshState();
      }
    } finally {
      setChecking(false);
    }
  }

  return { checking, claim, needsChannel, dismiss: () => setNeedsChannel(false) };
}
