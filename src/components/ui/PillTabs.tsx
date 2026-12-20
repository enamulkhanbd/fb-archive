import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';

export interface PillTabItem<T extends string> {
  id: T;
  label: string;
  count?: string | number;
  icon?: ReactNode;
}

const styles = stylex.create({
  strip: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    overflowX: 'auto',
    paddingBlock: '4px',
  },
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    borderWidth: 0,
    borderRadius: radiusVars['--radius-full'],
    paddingBlock: '8px',
    paddingInline: '14px',
    fontSize: '15px',
    fontWeight: 600,
    fontFamily: 'inherit',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
    transition: 'background-color 0.15s ease, color 0.15s ease',
  },
  pillActive: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-text-accent'],
  },
  count: {
    fontSize: '13px',
    fontWeight: 600,
    opacity: 0.85,
  },
});

interface PillTabsProps<T extends string> {
  items: PillTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
}

export default function PillTabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel = 'Tabs',
}: PillTabsProps<T>) {
  return (
    <div data-hide-scrollbar="" role="tablist" aria-label={ariaLabel} {...stylex.props(styles.strip)}>
      {items.map(item => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            {...stylex.props(styles.pill, active && styles.pillActive)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.count !== undefined && <span {...stylex.props(styles.count)}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
