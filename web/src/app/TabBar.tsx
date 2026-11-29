import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/icon-paths';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { navigate, navigation, VIEWS, type View } from './navigation';

const TAB_ICONS: Record<View, IconName> = {
  wallet: 'wallet',
  friends: 'users',
  home: 'home',
  servers: 'servers',
  more: 'grid',
};

export function TabBar() {
  const { t } = useI18n();
  const active = useStore(navigation, (view) => view);
  const buttons = useRef(new Map<View, HTMLButtonElement>());
  const [indicator, setIndicator] = useState<CSSProperties | null>(null);
  const animate = useRef(false);

  const measure = useCallback(() => {
    const button = buttons.current.get(navigation.get());
    if (!button) return;
    setIndicator({
      width: button.offsetWidth,
      height: button.offsetHeight,
      transform: `translate(${button.offsetLeft}px, ${button.offsetTop}px)`,
      transition: animate.current ? undefined : 'none',
    });
    animate.current = true;
  }, []);

  useLayoutEffect(measure, [active, measure]);

  useLayoutEffect(() => {
    const onResize = () => {
      animate.current = false;
      measure();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measure]);

  return (
    <nav className={indicator ? 'tabs has-indicator' : 'tabs'} aria-label="Main">
      <span className="tab-indicator" aria-hidden="true" style={indicator ?? undefined} />
      {VIEWS.map((view) => (
        <button
          key={view}
          ref={(node) => {
            if (node) buttons.current.set(view, node);
            else buttons.current.delete(view);
          }}
          type="button"
          className={view === active ? 'tab active' : 'tab'}
          aria-current={view === active ? 'page' : undefined}
          onClick={() => navigate(view)}
        >
          <Icon name={TAB_ICONS[view]} />
          {t(`tabs.${view}`)}
        </button>
      ))}
    </nav>
  );
}
