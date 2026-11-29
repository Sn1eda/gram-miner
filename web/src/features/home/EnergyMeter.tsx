import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ProgressBar';
import { useNow } from '../../hooks/useNow';
import { useI18n } from '../../i18n';
import { projectEnergy } from '../../lib/tap';
import { formatCountdown } from '../../lib/time';
import type { TapDto } from '../../shared/contracts';

export function EnergyMeter({ tap }: { tap: TapDto }) {
  const { t } = useI18n();
  const now = useNow();
  const { energy, max, nextInMs } = projectEnergy(tap, now);
  const empty = energy < 1;

  return (
    <div className={empty ? 'energy is-empty' : 'energy'}>
      <div className="energy-head">
        <span className="energy-title">
          <Icon name="bolt" />
          {t('home.energy')}
          <b className="num">
            {energy} / {max}
          </b>
        </span>
        <span className="energy-state num">
          {nextInMs === null
            ? t('home.energyFull')
            : t('home.energyNext', { time: formatCountdown(nextInMs, t('common.dayUnit')) })}
        </span>
      </div>
      <ProgressBar value={energy / max} tone="green" label={t('home.energy')} />
      <div className="energy-foot">{t('home.tapWorth', { seconds: tap.tapSeconds })}</div>
    </div>
  );
}
