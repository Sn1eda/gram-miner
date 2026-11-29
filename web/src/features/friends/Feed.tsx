import { Icon } from '../../components/Icon';
import { useNow } from '../../hooks/useNow';
import { useI18n } from '../../i18n';
import type { ReferralsDto } from '../../shared/contracts';

function relative(ms: number, locale: string): string {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  const minutes = Math.round(ms / 60_000);
  if (Math.abs(minutes) < 60) return format.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(-hours, 'hour');
  return format.format(-Math.round(hours / 24), 'day');
}

export function Feed({ feed }: { feed: ReferralsDto['feed'] }) {
  const { t, locale } = useI18n();
  const now = useNow(30_000);
  return (
    <div className="card section">
      <h2 className="feed-title">
        <span className="live-dot" />
        {t('feed.title')}
      </h2>
      {feed.length === 0 ? (
        <p className="caption">{t('feed.empty')}</p>
      ) : (
        <ul className="feed">
          {feed.map((item) => (
            <li key={item.id}>
              <Icon name="team" />
              <span>{t('feed.item', { name: item.referrerName })}</span>
              <time dateTime={item.at}>{relative(now - Date.parse(item.at), locale)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
