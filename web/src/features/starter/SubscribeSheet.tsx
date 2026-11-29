import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n';
import { openLink } from '../../lib/telegram';

interface SubscribeSheetProps {
  url: string;
  dailyAmount: string;
  hours: number;
  checking: boolean;
  onCheck: () => void;
  onClose: () => void;
}

const channelName = (url: string): string => {
  const match = /^https:\/\/t\.me\/(\w+)$/.exec(url);
  return match ? `@${match[1]}` : url;
};

export function SubscribeSheet({ url, dailyAmount, hours, checking, onCheck, onClose }: SubscribeSheetProps) {
  const { t } = useI18n();
  const channel = channelName(url);

  return (
    <Sheet title={t('free.alertTitle')} onClose={onClose} className="subscribe-sheet">
      <div className="subscribe-alert" role="alert">
        <span className="subscribe-icon">
          <Icon name="send" />
        </span>
        <p>{t('free.alertText', { channel, amount: dailyAmount, hours })}</p>
      </div>
      <div className="subscribe-actions">
        <Button variant="primary" icon="send" block onClick={() => openLink(url)}>
          {t('free.openChannel', { channel })}
        </Button>
        <Button variant="green" icon="check" block loading={checking} onClick={onCheck}>
          {t('free.subscribed')}
        </Button>
      </div>
    </Sheet>
  );
}
