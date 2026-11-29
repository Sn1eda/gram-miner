import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatGramAmount } from '../../lib/money';
import { openLink } from '../../lib/telegram';
import type { StarterDto } from '../../shared/contracts';
import { useStarterClaim } from './useStarterClaim';

/** Free starter server for channel members who have not switched it on yet. */
export function StarterCard({ starter, channelUrl, onStarted }: { starter: StarterDto; channelUrl: string | null; onStarted: () => void }) {
  const { t } = useI18n();
  const { checking, check } = useStarterClaim(onStarted);
  const daily = formatGramAmount(BigInt(starter.dailyNg));

  return (
    <section className={starter.claimed ? 'card starter-card is-paused' : 'card starter-card'}>
      <div className="starter-head">
        <span className="starter-icon">
          <Icon name={starter.claimed ? 'warning' : 'gift'} />
        </span>
        <div>
          <h2>{t('starter.title')}</h2>
          <p>{starter.claimed ? t('starter.paused') : t('starter.text', { amount: daily })}</p>
        </div>
      </div>
      <div className="starter-actions">
        {channelUrl && (
          <Button icon="send" onClick={() => openLink(channelUrl)}>
            {t('starter.subscribe')}
          </Button>
        )}
        <Button variant="green" icon="check" loading={checking} onClick={check}>
          {t('starter.check')}
        </Button>
      </div>
    </section>
  );
}
