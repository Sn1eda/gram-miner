import { useStore } from '../state/store';
import { toastStore } from '../state/toast';

export function Toast() {
  const { message, tone, visible } = useStore(toastStore, (state) => state);
  return (
    <div className={visible ? 'toast is-visible' : 'toast'} data-tone={tone} role="status" aria-live="polite">
      <span className="toast-dot" />
      <span className="toast-text">{message}</span>
    </div>
  );
}
