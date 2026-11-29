import { ICON_PATHS, type IconName } from './icon-paths';

const DUO_STYLE = { fill: 'var(--duo, currentColor)', opacity: 'var(--duo-opacity, .22)' } as const;

export function IconSprite() {
  return (
    <svg className="sprite" aria-hidden="true" focusable="false">
      {Object.entries(ICON_PATHS).map(([name, icon]) => (
        <symbol key={name} id={`i-${name}`} viewBox="0 0 256 256">
          <path d={icon.duo} style={DUO_STYLE} />
          <path d={icon.path} />
        </symbol>
      ))}
    </svg>
  );
}

interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className }: IconProps) {
  return (
    <svg className={className ? `icon ${className}` : 'icon'} aria-hidden="true" focusable="false">
      <use href={`#i-${name}`} />
    </svg>
  );
}
