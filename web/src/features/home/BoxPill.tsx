import { navigate } from '../../app/navigation';
import { useCountdownText } from '../../components/Countdown';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';

interface BoxPillProps {
  count: number;
  expiresAt: string | null;
}

export function BoxPill({ count, expiresAt }: BoxPillProps) {
  const { t } = useI18n();
  const left = useCountdownText(expiresAt);
  return (
    <button type="button" className="box-pill" onClick={() => navigate('friends')}>
      <span className="box-pill-icon">
        <Icon name="gift" />
      </span>
      <span className="box-pill-text">
        <b>{t('home.boxes', { count })}</b>
        {expiresAt && <span className="num">{t('home.boxesExpire', { time: left })}</span>}
      </span>
      <Icon name="caret" className="box-pill-caret" />
    </button>
  );
}
