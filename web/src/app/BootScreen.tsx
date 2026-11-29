import { useState } from 'react';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { useI18n } from '../i18n';
import { errorText } from '../lib/errors';
import { game, refreshState } from '../state/game';
import { useStore } from '../state/store';

export function BootScreen() {
  const { t } = useI18n();
  const error = useStore(game, (current) => current.error);
  const [retrying, setRetrying] = useState(false);

  if (!error) {
    return (
      <div className="boot" role="status" aria-live="polite">
        <span className="boot-spinner" aria-hidden="true" />
        <span className="caption">{t('common.loading')}</span>
      </div>
    );
  }

  async function retry() {
    setRetrying(true);
    await refreshState();
    setRetrying(false);
  }

  return (
    <div className="card gate">
      <span className="gate-icon">
        <Icon name="warning" />
      </span>
      <p>{errorText(error, t)}</p>
      <div className="stack">
        <Button variant="primary" loading={retrying} onClick={retry}>
          {t('common.retry')}
        </Button>
      </div>
    </div>
  );
}
