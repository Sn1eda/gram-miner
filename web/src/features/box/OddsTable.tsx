import { useI18n } from '../../i18n';
import { formatMult, formatPercent } from '../../lib/money';
import { cellTone, type Odds } from './strip';

export function OddsTable({ odds }: { odds: readonly Odds[] }) {
  const { t } = useI18n();
  const total = odds.reduce((sum, outcome) => sum + outcome.weight, 0) || 1;
  return (
    <table className="odds">
      <thead>
        <tr>
          <th scope="col">{t('more.multiplier')}</th>
          <th scope="col">{t('more.chance')}</th>
        </tr>
      </thead>
      <tbody>
        {odds.map((outcome) => (
          <tr key={outcome.multBp}>
            <td>
              <span className={`odds-mult tone-${cellTone(outcome.multBp)}`}>{formatMult(outcome.multBp)}</span>
            </td>
            <td className="num">{formatPercent(Math.round((outcome.weight * 10_000) / total))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
