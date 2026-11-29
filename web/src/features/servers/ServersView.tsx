import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ProgressBar';
import { useI18n } from '../../i18n';
import { formatGramRate } from '../../lib/money';
import { formatDate } from '../../lib/time';
import type { StateDto } from '../../shared/contracts';
import { useState } from 'react';
import { FreeServerCard } from '../starter/FreeServerCard';
import { PurchaseSheets } from './PaymentSheet';
import { TierCard } from './TierCard';
import { usePurchase, type TierId } from './usePurchase';

export function ServersView({ state }: { state: StateDto }) {
  const { t, locale } = useI18n();
  const purchase = usePurchase();
  const { slots, mining, features } = state;
  const slotsFree = slots.used < slots.limit;
  const baseByTier = new Map(state.tiers.map((tier) => [tier.id, BigInt(tier.baseNg)]));

  const [choosing, setChoosing] = useState<TierId | null>(null);

  return (
    <section className="view servers">
      <div className="card section">
        <h2>{t('servers.title')}</h2>
        <p className="lead">{t('servers.lead')}</p>
        <div className="slots">
          <div className="slots-head">
            <span>{t('servers.slots')}</span>
            <b className="num">{t('servers.slotsValue', { used: slots.used, limit: slots.limit })}</b>
          </div>
          <ProgressBar value={slots.limit ? slots.used / slots.limit : 0} tone={slotsFree ? 'blue' : 'amber'} label={t('servers.slots')} />
          <p className="caption">{slotsFree ? t('servers.slotsHint', { max: slots.max }) : t('servers.slotsFull')}</p>
        </div>
      </div>

      <div className="tier-list">
        {state.starter.enabled && <FreeServerCard starter={state.starter} />}
        {state.tiers.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            difficultyBp={mining.difficultyBp}
            multBp={mining.multBp}
            features={features}
            slotsFree={slotsFree}
            busy={purchase.busy}
            onChoose={setChoosing}
          />
        ))}
      </div>

      <div className="card section">
        <h2>{t('servers.owned')}</h2>
        {state.servers.length === 0 ? (
          <p className="lead">{t('servers.ownedEmpty')}</p>
        ) : (
          <div className="list">
            {state.servers.map((server) => (
              <div className="list-row" key={server.id}>
                <span className="server-row">
                  <Icon name="servers" />
                  {t('servers.tier', { tier: server.tier })}
                  <small>
                    {t(`servers.source.${server.source}`)} · {t('servers.since', { date: formatDate(server.boughtAt, locale) })}
                  </small>
                </span>
                <b className="num">{t('servers.output', { rate: formatGramRate(baseByTier.get(server.tier) ?? 0n, locale) })}</b>
              </div>
            ))}
          </div>
        )}
      </div>

      <PurchaseSheets state={state} choosing={choosing} purchase={purchase} onClose={() => setChoosing(null)} />
    </section>
  );
}
