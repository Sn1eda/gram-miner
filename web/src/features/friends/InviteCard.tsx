import { useRef } from 'react';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { haptic, shareLink } from '../../lib/telegram';
import { toast } from '../../state/toast';

async function copyText(text: string, fallback: HTMLInputElement | null): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall back to selection copy */
    }
  }
  if (!fallback) return false;
  fallback.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

export function InviteCard({ link }: { link: string }) {
  const { t } = useI18n();
  const field = useRef<HTMLInputElement>(null);

  async function copy() {
    if (await copyText(link, field.current)) {
      haptic.success();
      toast(t('toast.copied'), 'success');
    } else {
      haptic.error();
      toast(t('toast.copyFailed'), 'error');
    }
  }

  return (
    <div className="card section">
      <h2>{t('friends.title')}</h2>
      <p className="lead">{t('friends.lead')}</p>
      <input ref={field} className="field invite-field" readOnly value={link} aria-label={t('friends.link')} />
      <div className="actions">
        <Button variant="primary" icon="copy" onClick={copy}>
          {t('friends.copy')}
        </Button>
        <Button icon="share" onClick={() => shareLink(link, t('friends.shareText'))}>
          {t('friends.share')}
        </Button>
      </div>
    </div>
  );
}
