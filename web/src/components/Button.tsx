import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import type { IconName } from './icon-paths';

type Variant = 'primary' | 'secondary' | 'green' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: IconName;
  block?: boolean;
  loading?: boolean;
  ready?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  icon,
  block = false,
  loading = false,
  ready = false,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = ['btn', variant, block && 'block', loading && 'is-loading', ready && 'ready', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={classes} aria-busy={loading || undefined} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
