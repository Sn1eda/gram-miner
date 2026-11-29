import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { formatGramAmount } from '../../lib/money';
import { openLink } from '../../lib/telegram';
import type { StateDto } from '../../shared/contracts';
import { useStarterClaim } from './useStarterClaim';

/** Mining is locked until Telegram confirms the channel membership; the server enforces the same rule. */
export const miningLocked = (state: StateDto): boolean => state.channel.required && !state.channel.member;

/** Shown above the grey, still turbine: join the channel, confirm, and the mine starts. */
export function ChannelCard({ state, onUnlocked }: { state: StateDto; onUnlocked: () => void }) {
  const { t } = useI18n();
  const { checking, check } = useStarterClaim(onUnlocked);
  const { starter, channel } = state;
  const returning = starter.claimed || state.servers.length > 0;

  return (
    <section className="card channel-card">
      <div className="channel-card-head">
        <span className="channel-card-icon">
          <Icon name="send" />
        </span>
        <div>
          <h2>{t('gate.title')}</h2>
          <p>{returning ? t('gate.paused') : t('gate.text', { amount: formatGramAmount(BigInt(starter.dailyNg)) })}</p>
        </div>
      </div>
      <div className="channel-card-actions">
        {channel.url && (
          <Button variant="primary" icon="send" onClick={() => openLink(channel.url!)}>
            {t('starter.subscribe')}
          </Button>
        )}
        <Button variant="green" icon="check" loading={checking} onClick={check}>
          {t('gate.check')}
        </Button>
      </div>
    </section>
  );
}
