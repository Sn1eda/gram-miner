import { navigate } from '../../app/navigation';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { useI18n } from '../../i18n';
import { effectiveRate } from '../../lib/mining';
import { formatGramAmount, formatGramRate } from '../../lib/money';
import { useState } from 'react';
import type { StateDto } from '../../shared/contracts';
import { PurchaseSheets } from '../servers/PaymentSheet';
import { usePurchase, type TierId } from '../servers/usePurchase';

/**
 * Upsell with real numbers only: the player's current speed against the speed with the next tier
 * (the tier above their best server), priced in Stars. Hidden when slots are full.
 */
export function BoostCard({ state }: { state: StateDto }) {
  const { t, locale } = useI18n();
  const purchase = usePurchase();
  const [choosing, setChoosing] = useState<TierId | null>(null);
  const { slots, tiers, servers, mining, starter, features } = state;
  if (slots.used >= slots.limit) return null;

  const best = servers.reduce((top, server) => Math.max(top, server.tier), 0);
  const tier = tiers.find((candidate) => candidate.id === Math.min(4, best + 1));
  if (!tier) return null;

  const paidBase = BigInt(mining.baseRateNg);
  const free = starter.active ? BigInt(starter.rateNg) : 0n;
  const now = effectiveRate(paidBase, mining.difficultyBp, mining.multBp) + free;
  const next = effectiveRate(paidBase + BigInt(tier.baseNg), mining.difficultyBp, mining.multBp) + free;
  const tierDaily = effectiveRate(BigInt(tier.baseNg), mining.difficultyBp, mining.multBp) * 86_400n;
  const faster = now > 0n ? (Number(next) / Number(now)).toFixed(1) : null;

  return (
    <section className="card boost-card">
      <header className="boost-head">
        <h2>{t('boost.title')}</h2>
        <span className="badge boost-badge">{faster ? t('boost.faster', { value: faster }) : t('boost.start')}</span>
      </header>

      <div className="boost-bars">
        <div className="boost-row">
          <span>{t('boost.now')}</span>
          <b className="num">{formatGramRate(now, locale)}</b>
        </div>
        <ProgressBar value={next > 0n ? Number(now) / Number(next) : 0} tone="purple" label={t('boost.now')} />
        <div className="boost-row is-next">
          <span>{t('boost.with', { tier: tier.id })}</span>
          <b className="num">{formatGramRate(next, locale)}</b>
        </div>
        <ProgressBar value={1} tone="blue" label={t('boost.with', { tier: tier.id })} />
      </div>

      <footer className="boost-foot">
        <div className="boost-offer">
          <b className="num">{t('boost.daily', { amount: formatGramAmount(tierDaily) })}</b>
          <span className="num">
            {[features.starsPayments && t('boost.price', { stars: tier.priceStars }), features.cryptoPayments && `${tier.priceUsdt} USDT`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        <Button onClick={() => navigate('servers')}>{t('boost.all')}</Button>
        <Button
          variant="primary"
          loading={purchase.busy?.startsWith(`${tier.id}:`) ?? false}
          disabled={purchase.busy !== null}
          onClick={() => setChoosing(tier.id)}
        >
          {t('boost.take')}
        </Button>
      </footer>
      <PurchaseSheets state={state} choosing={choosing} purchase={purchase} onClose={() => setChoosing(null)} />
    </section>
  );
}
