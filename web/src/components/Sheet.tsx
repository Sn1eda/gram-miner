import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLatest } from '../hooks/useLatest';
import { useI18n } from '../i18n';

interface SheetProps {
  title: string;
  onClose: () => void;
  dismissible?: boolean;
  className?: string;
  children: ReactNode;
}

export function Sheet({ title, onClose, dismissible = true, className, children }: SheetProps) {
  const { t } = useI18n();
  const panel = useRef<HTMLDivElement>(null);
  const latest = useLatest({ dismissible, onClose });

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && latest.current.dismissible) latest.current.onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('has-sheet');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('has-sheet');
      previous?.focus();
    };
  }, [latest]);

  return createPortal(
    <div className="sheet-backdrop" onClick={dismissible ? onClose : undefined}>
      <div
        ref={panel}
        className={className ? `sheet ${className}` : 'sheet'}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="sheet-head">
          <h2>{title}</h2>
          {dismissible && (
            <button type="button" className="sheet-close" onClick={onClose} aria-label={t('common.close')}>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}
