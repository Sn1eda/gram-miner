import { Button } from '../../components/Button';
import { useCountdownText } from '../../components/Countdown';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatMult, formatGram } from '../../lib/money';
import type { RewardDto } from '../../shared/contracts';

const ORDER: Record<RewardDto['state'], number> = { CLAIMABLE: 0, LATE: 1, HOLD: 2, CLAIMED: 3, EXPIRED: 4, VOID: 5 };

const openable = (reward: RewardDto): boolean => reward.state === 'CLAIMABLE' || reward.state === 'LATE';

function RewardRow({ reward, onOpen }: { reward: RewardDto; onOpen: (reward: RewardDto) => void }) {
  const { t } = useI18n();
  const deadline = reward.state === 'HOLD' ? reward.holdUntil : openable(reward) ? reward.expiresAt : null;
  const left = useCountdownText(deadline);

  const status = (() => {
    switch (reward.state) {
      case 'HOLD':
      case 'CLAIMABLE':
      case 'LATE':
        return t(`rewards.state.${reward.state}`, { time: left });
      case 'CLAIMED':
        return t('rewards.state.CLAIMED', { amount: formatGram(BigInt(reward.finalNg ?? '0')) });
      default:
        return t(`rewards.state.${reward.state}`);
    }
  })();

  return (
    <li className="reward" data-state={reward.state}>
      <span className="reward-icon">
        <Icon name="gift" />
      </span>
      <div className="reward-body">
        <b>{t('rewards.from', { name: reward.refereeName })}</b>
        <span className="reward-status num">{status}</span>
      </div>
      {reward.pity && reward.state === 'HOLD' && <span className="badge good">{t('rewards.pity')}</span>}
      {reward.state === 'CLAIMED' && reward.multBp !== null && <span className="badge">{formatMult(reward.multBp)}</span>}
      {openable(reward) && (
        <Button variant={reward.state === 'LATE' ? 'secondary' : 'primary'} className="reward-open" onClick={() => onOpen(reward)}>
          {t('rewards.open')}
        </Button>
      )}
    </li>
  );
}

export function RewardList({ rewards, onOpen }: { rewards: readonly RewardDto[]; onOpen: (reward: RewardDto) => void }) {
  const { t } = useI18n();
  const sorted = [...rewards].sort((a, b) => ORDER[a.state] - ORDER[b.state] || b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="card section">
      <h2>{t('rewards.title')}</h2>
      <p className="lead">{t('rewards.holdHint')}</p>
      {sorted.length === 0 ? (
        <p className="caption">{t('rewards.empty')}</p>
      ) : (
        <ul className="rewards">
          {sorted.map((reward) => (
            <RewardRow key={reward.id} reward={reward} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </div>
  );
}
