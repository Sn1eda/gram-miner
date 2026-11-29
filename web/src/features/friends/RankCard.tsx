import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ProgressBar';
import { useI18n } from '../../i18n';
import { GramAmount } from '../../components/GramAmount';
import { formatGram, formatPercent, ratio } from '../../lib/money';
import type { StateDto } from '../../shared/contracts';

export function RankCard({ rank }: { rank: StateDto['rank'] }) {
  const { t } = useI18n();
  const team = BigInt(rank.teamNg);
  const floor = rank.current ? BigInt(rank.current.teamNg) : 0n;
  const target = rank.next ? BigInt(rank.next.teamNg) : null;
  const progress = target === null ? 1 : ratio(team - floor, target - floor);

  return (
    <div className="card section rank">
      <div className="rank-head">
        <span className="rank-icon">
          <Icon name="crown" />
        </span>
        <div>
          <div className="label">{t('rank.title')}</div>
          <b className="rank-name">{rank.current ? t(`rank.${rank.current.key}`) : t('rank.none')}</b>
        </div>
        {rank.current && (
          <span className="rank-perks">
            {t('rank.perks', { bonus: formatPercent(rank.current.bonusBp), slots: rank.current.slots })}
          </span>
        )}
      </div>
      <ProgressBar value={progress} tone="purple" label={t('rank.title')} />
      <div className="rank-foot">
        <span>
          {t('rank.team')}: <GramAmount ng={team} />
          {t('common.perDay')}
        </span>
        <span>
          {rank.next && target !== null
            ? t('rank.toNext', { value: formatGram(target - team), rank: t(`rank.${rank.next.key}`) })
            : t('rank.max')}
        </span>
      </div>
    </div>
  );
}
