import type { ReactNode } from 'react';
import { GramAmount, GramCoin } from '../../components/GramAmount';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n';
import { effectiveRate } from '../../lib/mining';
import { formatGramAmount, formatTon } from '../../lib/money';
import type { StateDto } from '../../shared/contracts';
import { TonPaymentSheet } from './TonPaymentSheet';
import type { PaymentMethod, TierId, usePurchase } from './usePurchase';

type Purchase = ReturnType<typeof usePurchase>;

interface OptionProps {
  icon: ReactNode;
  title: string;
  text: string;
  price: ReactNode;
  tone?: 'accent';
  disabled?: boolean;
  onPick: () => void;
}

function PayOption({ icon, title, text, price, tone, disabled = false, onPick }: OptionProps) {
  return (
    <button type="button" className={tone ? `pay-option is-${tone}` : 'pay-option'} disabled={disabled} onClick={onPick}>
      <span className="pay-option-icon">{icon}</span>
      <span className="pay-option-text">
        <b>{title}</b>
        <small>{text}</small>
      </span>
      <span className="pay-option-price num">{price}</span>
    </button>
  );
}

interface PaymentSheetProps {
  state: StateDto;
  tier: TierId;
  purchase: Purchase;
  onClose: () => void;
}

/** One way to buy everywhere in the app: Telegram Stars, CryptoBot (USDT), TON via TON Connect, and mined GRAM. */
export function PaymentSheet({ state, tier: tierId, purchase, onClose }: PaymentSheetProps) {
  const { t } = useI18n();
  const tier = state.tiers.find((candidate) => candidate.id === tierId);
  if (!tier) return null;
  const { features, mining } = state;
  const daily = effectiveRate(BigInt(tier.baseNg), mining.difficultyBp, mining.multBp) * 86_400n;
  const priceNg = BigInt(tier.priceNg);
  const banked = BigInt(mining.bankedNg);

  const pick = (method: PaymentMethod) => {
    onClose();
    void purchase.buy(tier.id, method);
  };

  return (
    <Sheet title={t('pay.title', { tier: tier.id })} onClose={onClose} className="pay-sheet">
      <p className="pay-sub num">{t('pay.subtitle', { amount: formatGramAmount(daily) })}</p>
      <div className="pay-options">
        {features.starsPayments && (
          <PayOption
            icon={<span aria-hidden="true">⭐</span>}
            title={t('pay.stars')}
            text={t('pay.starsText')}
            price={`${tier.priceStars} ⭐`}
            onPick={() => pick('stars')}
          />
        )}
        {features.cryptoPayments && (
          <PayOption
            tone="accent"
            icon={<Icon name="coins" />}
            title={t('pay.crypto')}
            text={t('pay.cryptoText')}
            price={`${tier.priceUsdt} USDT`}
            onPick={() => pick('crypto')}
          />
        )}
        {features.tonPayments && (
          <PayOption
            icon={<Icon name="wallet" />}
            title={t('pay.ton')}
            text={t('pay.tonText')}
            price={`${formatTon(BigInt(tier.priceNanoTon))} TON`}
            onPick={() => pick('ton')}
          />
        )}
        {features.gramShop && (
          <PayOption
            icon={<GramCoin />}
            title={t('pay.gram')}
            text={banked >= priceNg ? t('pay.gramText') : t('pay.gramShort', { amount: formatGramAmount(priceNg - banked) })}
            price={<GramAmount ng={priceNg} coin={false} />}
            disabled={banked < priceNg}
            onPick={() => pick('gram')}
          />
        )}
      </div>
      <button type="button" className="pay-cancel" onClick={onClose}>
        {t('pay.cancel')}
      </button>
    </Sheet>
  );
}

/** The payment sheet for the chosen tier, plus the TON transfer sheet when TON is switched on. */
export function PurchaseSheets({
  state,
  choosing,
  purchase,
  onClose,
}: {
  state: StateDto;
  choosing: TierId | null;
  purchase: Purchase;
  onClose: () => void;
}) {
  return (
    <>
      {choosing !== null && <PaymentSheet state={state} tier={choosing} purchase={purchase} onClose={onClose} />}
      {purchase.tonCheckout && (
        <TonPaymentSheet tier={purchase.tonCheckout.tier} invoice={purchase.tonCheckout.invoice} onClose={purchase.closeTonCheckout} />
      )}
    </>
  );
}
