import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { endpoints } from '../../lib/endpoints';
import { errorText } from '../../lib/errors';
import { haptic, showAlert } from '../../lib/telegram';
import { zWithdrawBody } from '../../shared/contracts';
import { NG_PER_GRAM, formatGramAmount } from '../../shared/units';
import { applyBanked } from '../../state/game';
import { toast } from '../../state/toast';

export function WithdrawCard({ bankedNg, minNg }: { bankedNg: string; minNg: string }) {
  const { t } = useI18n();
  const [address, setAddress] = useState('');
  const [sending, setSending] = useState(false);

  const balance = BigInt(bankedNg);
  const min = BigInt(minNg);
  const eligible = balance >= min;
  const valid = zWithdrawBody.safeParse({ address }).success;
  const invalid = eligible && address.trim() !== '' && !valid;

  const message = !eligible
    ? t('withdraw.belowMin', { min: (min / NG_PER_GRAM).toString(), balance: formatGramAmount(balance) })
    : invalid
      ? t('withdraw.invalid')
      : t('withdraw.amount', { amount: formatGramAmount(balance) });
  const isError = !eligible || invalid;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !eligible || !valid) return;
    haptic.tap();
    setSending(true);
    try {
      const result = await endpoints.withdraw({ address: address.trim() });
      applyBanked(result.bankedNg);
      haptic.success();
      setAddress('');
      void showAlert(t('withdraw.accepted', { amount: formatGramAmount(BigInt(result.amountNg)) }));
    } catch (error) {
      haptic.error();
      toast(errorText(error, t), 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="card section withdraw" onSubmit={submit} noValidate>
      <h2>{t('withdraw.title')}</h2>
      <input
        className="field"
        type="text"
        name="address"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
        placeholder={t('withdraw.address')}
        aria-label={t('withdraw.address')}
        aria-invalid={invalid}
        aria-describedby="withdraw-message"
        disabled={!eligible || sending}
        value={address}
        onChange={(event) => setAddress(event.target.value)}
      />
      <p
        id="withdraw-message"
        className={isError ? 'field-message is-error' : 'field-message'}
        role={isError ? 'alert' : undefined}
      >
        {isError && <Icon name="warning" />}
        <span>{message}</span>
      </p>
      <Button type="submit" variant="primary" icon="send" block loading={sending} disabled={!eligible || !valid}>
        {t('withdraw.send')}
      </Button>
    </form>
  );
}
