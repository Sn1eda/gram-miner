import { navigate } from '../../app/navigation';
import { AnimatedGram } from '../../components/AnimatedGram';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatGramAmount } from '../../lib/money';
import { GRAM_SYMBOL } from '../../shared/units';
import type { MiningDto } from '../../shared/contracts';

export function BalanceCard({ mining }: { mining: MiningDto }) {
  const { t } = useI18n();
  const perDay = BigInt(mining.rateNg) * 86_400n;
  return (
    <section className="card balance-card">
      <div className="balance-main">
        <span className="balance-label">{t('home.balance')}</span>
        <div className="balance-value">
          <AnimatedGram ng={BigInt(mining.bankedNg)} coin={false} />
          <span className="balance-ticker">{GRAM_SYMBOL}</span>
        </div>
      </div>
      <div className="balance-side">
        <button className="icon-btn" type="button" aria-label={t('header.wallet')} onClick={() => navigate('wallet')}>
          <Icon name="wallet" />
        </button>
        {perDay > 0n && <span className="balance-chip num">{t('home.perDay', { amount: formatGramAmount(perDay) })}</span>}
      </div>
    </section>
  );
}
