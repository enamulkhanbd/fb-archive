import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  count?: number | string;
  icon?: ReactNode;
}

export type HeaderTone = 'blue' | 'purple' | 'green' | 'orange' | 'pink' | 'cyan' | 'red' | 'amber';

interface PageHeaderProps<T extends string = string> {
  icon: ReactNode;
  tone?: HeaderTone;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  tabs?: TabOption<T>[];
  activeTab?: T;
  onTabChange?: (id: T) => void;
}

const styles = stylex.create({
  cardWrap: {
    marginBottom: '16px',
    overflow: 'hidden',
  },
  headerRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingTop: '18px',
    paddingInline: '20px',
    paddingBottom: '20px',
  },
  headerRowWithTabs: {
    paddingBottom: '14px',
  },
  identity: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
  },
  iconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: radiusVars['--radius-full'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toneBlue: {
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-accent'],
  },
  tonePurple: {
    backgroundColor: colorVars['--color-background-purple'],
    color: colorVars['--color-icon-purple'],
  },
  toneGreen: {
    backgroundColor: colorVars['--color-background-green'],
    color: colorVars['--color-icon-green'],
  },
  toneOrange: {
    backgroundColor: colorVars['--color-background-orange'],
    color: colorVars['--color-icon-orange'],
  },
  tonePink: {
    backgroundColor: colorVars['--color-background-pink'],
    color: colorVars['--color-icon-pink'],
  },
  toneCyan: {
    backgroundColor: colorVars['--color-background-cyan'],
    color: colorVars['--color-icon-cyan'],
  },
  toneRed: {
    backgroundColor: colorVars['--color-background-red'],
    color: colorVars['--color-icon-red'],
  },
  toneAmber: {
    backgroundColor: colorVars['--color-background-yellow'],
    color: colorVars['--color-icon-yellow'],
  },
  titleCol: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: {
      default: '100%',
      '@media (min-width: 640px)': 'auto',
    },
  },
  tabStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    overflowX: 'auto',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    paddingInline: '12px',
    paddingTop: '4px',
  },
  tabBtn: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    paddingBlock: '12px',
    paddingInline: '14px',
    borderRadius: radiusVars['--radius-element'],
    fontSize: '14px',
    fontWeight: 600,
    flexShrink: 0,
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
    cursor: 'pointer',
    transitionProperty: 'background-color, color',
    transitionDuration: '120ms',
  },
  tabBtnActive: {
    color: colorVars['--color-accent'],
    backgroundColor: {
      default: 'transparent',
      ':hover': 'transparent',
    },
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: '8px',
    right: '8px',
    height: '3px',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
    backgroundColor: colorVars['--color-accent'],
  },
});

const TONE_MAP = {
  blue: styles.toneBlue,
  purple: styles.tonePurple,
  green: styles.toneGreen,
  orange: styles.toneOrange,
  pink: styles.tonePink,
  cyan: styles.toneCyan,
  red: styles.toneRed,
  amber: styles.toneAmber,
} as const;

export default function PageHeader<T extends string = string>({
  icon,
  tone = 'blue',
  title,
  subtitle,
  actions,
  tabs,
  activeTab,
  onTabChange,
}: PageHeaderProps<T>) {
  return (
    <Card padding={0} elevation="low" xstyle={styles.cardWrap}>
      <div
        {...stylex.props(
          styles.headerRow,
          tabs && tabs.length > 0 && styles.headerRowWithTabs
        )}
      >
        <div {...stylex.props(styles.identity)}>
          <div {...stylex.props(styles.iconCircle, TONE_MAP[tone])}>{icon}</div>
          <div {...stylex.props(styles.titleCol)}>
            <Heading level={1} weight="bold" maxLines={1}>
              {title}
            </Heading>
            {subtitle && (
              <Text size="sm" color="secondary" maxLines={1}>
                {subtitle}
              </Text>
            )}
          </div>
        </div>

        {actions && <div {...stylex.props(styles.actions)}>{actions}</div>}
      </div>

      {tabs && tabs.length > 0 && onTabChange && (
        <div data-hide-scrollbar="" {...stylex.props(styles.tabStrip)} role="tablist">
          {tabs.map(t => {
            const isActive = t.id === activeTab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(t.id)}
                {...stylex.props(styles.tabBtn, isActive && styles.tabBtnActive)}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <Badge
                    variant={isActive ? 'blue' : 'neutral'}
                    label={String(t.count)}
                  />
                )}
                {isActive && <span {...stylex.props(styles.tabIndicator)} />}
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
