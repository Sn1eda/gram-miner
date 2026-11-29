import { AnimatedGram } from '../../components/AnimatedGram';
import { Countdown } from '../../components/Countdown';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatGram } from '../../lib/money';
import type { StateDto } from '../../shared/contracts';

export function JackpotCard({ jackpot }: { jackpot: StateDto['jackpot'] }) {
  const { t } = useI18n();
  return (
    <section className="card jackpot" aria-label={t('jackpot.title')}>
      <span className="jackpot-icon">
        <Icon name="trophy" />
      </span>
      <div className="jackpot-body">
        <div className="label">{t('jackpot.title')}</div>
        <div className="jackpot-amount">
          <AnimatedGram ng={BigInt(jackpot.amountNg)} />
        </div>
        {jackpot.lastWinner && (
          <div className="jackpot-winner">
            {t('jackpot.lastWinner', {
              name: jackpot.lastWinner.name,
              amount: formatGram(BigInt(jackpot.lastWinner.amountNg)),
            })}
          </div>
        )}
      </div>
      <div className="jackpot-timer">
        <Icon name="timer" />
        <Countdown to={jackpot.nextDrawAt} />
      </div>
      <p className="jackpot-note">{t('jackpot.note')}</p>
    </section>
  );
}
