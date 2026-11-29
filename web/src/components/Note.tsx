import type { ReactNode } from 'react';
import { Icon } from './Icon';

export function Note({ icon = 'info', children }: { icon?: 'info' | 'warning'; children: ReactNode }) {
  return (
    <div className="note" data-icon={icon}>
      <Icon name={icon} />
      <p>{children}</p>
    </div>
  );
}
