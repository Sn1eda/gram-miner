import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic } from '../../lib/telegram';
import { zContactBody } from '../../shared/contracts';
import { toast } from '../../state/toast';

const NAME_MAX = zContactBody.shape.name.maxLength ?? undefined;

/** «Зв'язок з менеджером»: the name goes to the manager's Telegram chat, the manager writes back. */
export function ManagerContactCard() {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const blank = name.trim() === '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || blank) return;
    haptic.tap();
    setSending(true);
    try {
      await endpoints.contact({ name });
      haptic.success();
      setName('');
      input.current?.blur();
      toast(t('manager.sent'), 'success');
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="card section manager-contact" onSubmit={submit}>
      <h2>{t('manager.title')}</h2>
      <input
        ref={input}
        className="field"
        type="text"
        name="name"
        autoComplete="name"
        enterKeyHint="send"
        maxLength={NAME_MAX}
        placeholder={t('manager.name')}
        aria-label={t('manager.name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" variant="primary" icon="send" block loading={sending} disabled={blank}>
        {t('manager.send')}
      </Button>
    </form>
  );
}
