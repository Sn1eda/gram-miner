import { Button } from '../../components/Button';
import { useCountdownText } from '../../components/Countdown';
import { useI18n } from '../../i18n';
import { formatGramShort } from '../../lib/money';
import type { StarterDto } from '../../shared/contracts';
import { SubscribeSheet } from './SubscribeSheet';
import { useStarterClaim } from './useStarterClaim';

type Status = 'offer' | 'active' | 'paused' | 'expired';

const statusOf = (starter: StarterDto): Status =>
  starter.expired ? 'expired' : starter.active ? 'active' : starter.claimed ? 'paused' : 'offer';

export function FreeServerCard({ starter, onStarted }: { starter: StarterDto; onStarted?: () => void }) {
  const { t } = useI18n();
  const claim = useStarterClaim(onStarted);
  const status = statusOf(starter);
  const left = useCountdownText(status === 'active' || status === 'paused' ? starter.expiresAt : null);
  const daily = formatGramShort(BigInt(starter.dailyNg));
  const hours = Math.round(starter.durationSeconds / 3600);

  const text = {
    offer: t('free.offer', { hours }),
    active: t('free.active', { time: left }),
    paused: t('free.paused', { time: left }),
    expired: t('free.expired', { hours }),
  }[status];

  return (
    <article className={`card tier tier-free is-${status}`}>
      <header className="tier-head">
        <span className="tier-badge">{t('free.badge')}</span>
        <div className="tier-rate">
          <b className="num">{t('free.daily', { amount: daily })}</b>
          <span>{t('free.duration', { hours })}</span>
        </div>
      </header>
      <p className="free-text">{text}</p>
      {(status === 'offer' || status === 'paused') && (
        <Button variant="green" icon="gift" block loading={claim.checking} onClick={claim.claim}>
          {status === 'offer' ? t('free.claim') : t('free.resume')}
        </Button>
      )}
      {claim.needsChannel && starter.channelUrl && (
        <SubscribeSheet
          url={starter.channelUrl}
          dailyAmount={daily}
          hours={hours}
          checking={claim.checking}
          onCheck={claim.claim}
          onClose={claim.dismiss}
        />
      )}
    </article>
  );
}
