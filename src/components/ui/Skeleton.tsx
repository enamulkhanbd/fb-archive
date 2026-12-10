import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Card } from '@astryxdesign/core/Card';
import { Skeleton as AstryxSkeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';

const styles = stylex.create({
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  postBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  col: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    flex: 1,
    minWidth: 0,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      '@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
      '@media (min-width: 1024px)': 'repeat(3, minmax(0, 1fr))',
    },
    gap: '12px',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(1, minmax(0, 1fr))',
      '@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
    },
    gap: '12px',
  },
  emptyInner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    paddingBlock: '48px',
    paddingInline: '24px',
    gap: '8px',
  },
  emptyIconWrap: {
    width: '48px',
    height: '48px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-icon-secondary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '4px',
  },
  emptyDesc: {
    maxWidth: '448px',
  },
  emptyAction: {
    marginTop: '8px',
  },
});

export function PostSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div {...stylex.props(styles.stack)}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} padding={4} elevation="low">
          <div {...stylex.props(styles.postBody)}>
            <div {...stylex.props(styles.row)}>
              <AstryxSkeleton width={40} height={40} radius="rounded" index={i} />
              <div {...stylex.props(styles.col)}>
                <AstryxSkeleton width={144} height={14} radius={1} index={i} />
                <AstryxSkeleton width={96} height={10} radius={1} index={i} />
              </div>
            </div>
            <div {...stylex.props(styles.col)}>
              <AstryxSkeleton width="100%" height={14} radius={1} index={i} />
              <AstryxSkeleton width="84%" height={14} radius={1} index={i} />
              <AstryxSkeleton width="66%" height={14} radius={1} index={i} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function GridSkeleton({
  count = 9,
  columns = 3,
}: {
  count?: number;
  columns?: 2 | 3;
}) {
  return (
    <div {...stylex.props(columns === 2 ? styles.grid2 : styles.grid)}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} padding={3} elevation="low">
          <div {...stylex.props(styles.row)}>
            <AstryxSkeleton width={48} height={48} radius="rounded" index={i} />
            <div {...stylex.props(styles.col)}>
              <AstryxSkeleton width="75%" height={14} radius={1} index={i} />
              <AstryxSkeleton width="50%" height={10} radius={1} index={i} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Card padding={0} elevation="low">
      <div {...stylex.props(styles.emptyInner)}>
        {icon && <div {...stylex.props(styles.emptyIconWrap)}>{icon}</div>}
        <Text size="lg" weight="semibold" color="primary">
          {title}
        </Text>
        {description && (
          <div {...stylex.props(styles.emptyDesc)}>
            <Text size="sm" color="secondary">
              {description}
            </Text>
          </div>
        )}
        {action && <div {...stylex.props(styles.emptyAction)}>{action}</div>}
      </div>
    </Card>
  );
}
