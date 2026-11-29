import { AnimatedGram } from '../components/AnimatedGram';
import { GramCoin } from '../components/GramAmount';
import { Icon } from '../components/Icon';
import { useI18n } from '../i18n';
import { game } from '../state/game';
import { useStore } from '../state/store';
import { navigate } from './navigation';

export function Header() {
  const { t } = useI18n();
  const banked = useStore(game, (state) => state.state?.mining.bankedNg ?? '0');
  return (
    <header className="top">
      <div className="balance">
        <span className="coin">
          <GramCoin />
        </span>
        <div>
          <div className="label">{t('header.balance')}</div>
          <div className="amount">
            <AnimatedGram ng={BigInt(banked)} coin={false} />
          </div>
        </div>
      </div>
      <button className="icon-btn" type="button" aria-label={t('header.wallet')} onClick={() => navigate('wallet')}>
        <Icon name="wallet" />
      </button>
    </header>
  );
}
