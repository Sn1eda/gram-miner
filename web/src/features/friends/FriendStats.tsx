import { useCountdownText } from '../../components/Countdown';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatGramShort, formatMult, formatPercent } from '../../lib/money';
import type { ReferralsDto } from '../../shared/contracts';

const BP_ONE = 10_000;

export function FriendStats({ referrals }: { referrals: ReferralsDto }) {
  const { t } = useI18n();
  const comboLeft = useCountdownText(referrals.comboExpiresAt);
  const comboActive = referrals.comboExpiresAt !== null && referrals.comboBp > BP_ONE;

  return (
    <div className="card section">
      <div className="list">
        <div className="list-row">
          <span>{t('friends.active')}</span>
          <b className="num">{referrals.refCount}</b>
        </div>
        <div className="list-row">
          <span>{t('friends.boxReward')}</span>
          <b className="num">
            {t('friends.boxRewardValue', {
              min: formatGramShort(BigInt(referrals.boxBaseNg)),
              max: formatGramShort(BigInt(referrals.boxMaxNg)),
            })}
          </b>
        </div>
        <div className="list-row">
          <span>{t('friends.bonus')}</span>
          <b className="num">+{formatPercent(referrals.refBonusBp)}</b>
        </div>
        <div className="list-row">
          <span className="combo-label">
            <Icon name="fire" className={comboActive ? 'combo-hot' : undefined} />
            {t('friends.combo')}
          </span>
          <b className="num">
            {comboActive
              ? t('friends.comboActive', { value: formatMult(referrals.comboBp), time: comboLeft })
              : formatMult(BP_ONE)}
          </b>
        </div>
      </div>
      <p className="caption">
        {comboActive
          ? t('friends.nextCombo', { value: formatMult(referrals.nextComboBp) })
          : t('friends.comboIdle')}{' '}
        {referrals.nextIsPity ? t('friends.pityNext') : t('friends.pityHint', { n: referrals.pityEvery })}
      </p>
    </div>
  );
}
