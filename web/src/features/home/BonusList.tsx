import type { ReactNode } from 'react';
import { navigate } from '../../app/navigation';
import { Icon } from '../../components/Icon';
import type { IconName } from '../../components/icon-paths';
import { useI18n } from '../../i18n';
import { formatGramAmount } from '../../lib/money';
import type { StateDto } from '../../shared/contracts';

interface BonusRowProps {
  icon: IconName;
  title: string;
  text: string;
  trailing?: ReactNode;
  onClick?: () => void;
}

function BonusRow({ icon, title, text, trailing, onClick }: BonusRowProps) {
  const body = (
    <>
      <span className="bonus-icon">
        <Icon name={icon} />
      </span>
      <span className="bonus-text">
        <b>{title}</b>
        <small>{text}</small>
      </span>
      {trailing}
    </>
  );
  return onClick ? (
    <button type="button" className="card bonus-row" onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="card bonus-row">{body}</div>
  );
}

export function BonusList({ state }: { state: StateDto }) {
  const { t } = useI18n();
  const { starter, servers } = state;
  const caret = <Icon name="caret" className="bonus-caret" />;

  return (
    <section className="bonuses" aria-label={t('bonuses.title')}>
      <h3 className="bonuses-title">{t('bonuses.title')}</h3>

      {starter.enabled && starter.active && (
        <BonusRow
          icon="gift"
          title={t('starter.title')}
          text={t('starter.active', { amount: formatGramAmount(BigInt(starter.dailyNg)) })}
          trailing={<Icon name="check" className="bonus-done" />}
        />
      )}

      <BonusRow
        icon="team"
        title={t('bonuses.friends')}
        text={t('bonuses.friendsText')}
        trailing={caret}
        onClick={() => navigate('friends')}
      />

      <button type="button" className="card bonus-banner" onClick={() => navigate('friends')}>
        <span className="bonus-banner-text">
          <b>{t('bonuses.bannerTitle')}</b>
          <small>{t('bonuses.bannerText')}</small>
        </span>
        <span className="bonus-banner-art" aria-hidden="true">
          <Icon name="users" />
          <i className="spark-dot" />
          <i className="spark-dot" />
        </span>
      </button>

      <BonusRow
        icon="servers"
        title={t('bonuses.servers')}
        text={t('bonuses.serversText', { count: servers.length })}
        trailing={
          <span className="bonus-link">
            {t('bonuses.catalog')}
            {caret}
          </span>
        }
        onClick={() => navigate('servers')}
      />
    </section>
  );
}
