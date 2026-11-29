import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { effectiveRate } from '../../lib/mining';
import { formatGramRate } from '../../lib/money';
import type { Features, StateDto } from '../../shared/contracts';
import type { PurchaseKey, TierId } from './usePurchase';

type TierDto = StateDto['tiers'][number];

interface TierCardProps {
  tier: TierDto;
  difficultyBp: number;
  multBp: number;
  features: Features;
  slotsFree: boolean;
  busy: PurchaseKey | null;
  onChoose: (tier: TierId) => void;
}

/** A tier with its real output; «Buy» opens the payment sheet with every way to pay. */
export function TierCard({ tier, difficultyBp, multBp, features, slotsFree, busy, onChoose }: TierCardProps) {
  const { t, locale } = useI18n();
  const base = BigInt(tier.baseNg);
  const effective = effectiveRate(base, difficultyBp, multBp);
  const paying = busy?.startsWith(`${tier.id}:`) ?? false;
  const prices = [
    features.starsPayments && `${tier.priceStars} ⭐`,
    features.cryptoPayments && `${tier.priceUsdt} USDT`,
  ].filter(Boolean);

  return (
    <article className="card tier" data-tier={tier.id}>
      <header className="tier-head">
        <span className="tier-badge">{t('servers.tier', { tier: tier.id })}</span>
        <div className="tier-rate">
          <b className="num">{t('home.rate', { rate: formatGramRate(effective, locale) })}</b>
          <span>{t('servers.output', { rate: formatGramRate(base, locale) })}</span>
        </div>
      </header>
      <div className="tier-actions">
        <span className="tier-prices num">{prices.join(' · ')}</span>
        <Button variant="primary" loading={paying} disabled={!slotsFree || busy !== null} onClick={() => onChoose(tier.id)}>
          {t('servers.buy')}
        </Button>
      </div>
    </article>
  );
}
