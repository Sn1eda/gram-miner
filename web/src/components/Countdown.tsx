import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n';
import { formatCountdown } from '../lib/time';

interface CountdownProps {
  to: string | number;
}

export function Countdown({ to }: CountdownProps) {
  const now = useNow();
  const { t } = useI18n();
  const target = typeof to === 'number' ? to : Date.parse(to);
  return <span className="num">{formatCountdown(target - now, t('common.dayUnit'))}</span>;
}

export function useCountdownText(to: string | number | null): string {
  const now = useNow();
  const { t } = useI18n();
  if (to === null) return '';
  const target = typeof to === 'number' ? to : Date.parse(to);
  return formatCountdown(target - now, t('common.dayUnit'));
}
