import { endpoints } from '../../lib/endpoints';
import { wait } from '../../lib/time';
import { whenVisible } from '../../lib/visibility';
import type { InvoiceStatus } from '../../shared/contracts';

const FAST_POLL_MS = 4000;
const SLOW_POLL_MS = 10_000;
const FAST_WINDOW_MS = 60_000;

const settled = (status: InvoiceStatus): boolean =>
  status.state === 'PAID' || status.state === 'EXPIRED' || status.state === 'REFUNDED';

export async function pollInvoice(
  id: string,
  { timeoutMs, onUpdate, signal }: { timeoutMs: number; onUpdate?: (status: InvoiceStatus) => void; signal?: AbortSignal },
): Promise<InvoiceStatus | null> {
  const started = Date.now();
  let last: InvoiceStatus | null = null;
  while (Date.now() - started < timeoutMs && !signal?.aborted) {
    await whenVisible(signal);
    if (signal?.aborted) break;
    try {
      last = await endpoints.invoice(id);
      onUpdate?.(last);
      if (settled(last)) return last;
    } catch {
      /* transient errors: keep polling until the deadline */
    }
    await wait(Date.now() - started < FAST_WINDOW_MS ? FAST_POLL_MS : SLOW_POLL_MS);
  }
  return last;
}
