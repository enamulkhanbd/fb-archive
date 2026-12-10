import * as stylex from '@stylexjs/stylex';
import { Bookmark, ExternalLink, Folder } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { SavedData } from '../types/archive';
import { formatFullDate } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  collectionsTitle: {
    fontSize: '12px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: colorVars['--color-text-secondary'],
    marginBottom: '12px',
  },
  collectionsWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  collectionChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    paddingBlock: '8px',
    paddingInline: '14px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    fontWeight: 600,
  },
  itemsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  itemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
});

export default function SavedPage() {
  const { data, loading } = useArchiveData<SavedData>('saved/index.json');

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Bookmark size={22} />}
        tone="purple"
        title="Saved"
        subtitle={`${data?.items.length || 0} saved items · ${data?.collections.length || 0} collections`}
      />

      {data && data.collections.length > 0 && (
        <Card padding={4} elevation="low">
          <div {...stylex.props(styles.collectionsTitle)}>Collections</div>
          <div {...stylex.props(styles.collectionsWrap)}>
            {data.collections.map(col => (
              <div key={col.id} {...stylex.props(styles.collectionChip)}>
                <Folder size={16} color="var(--color-icon-purple)" />
                <span>{col.name}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {loading ? (
        <PostSkeleton count={3} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<Bookmark size={24} />} title="No saved items" />
      ) : (
        <div {...stylex.props(styles.itemsStack)}>
          {data.items.map(item => (
            <Card key={item.id} padding={4} elevation="low">
              <div {...stylex.props(styles.itemRow)}>
                <div style={{ minWidth: 0 }}>
                  <Text size="sm" weight="semibold" color="primary" display="block">
                    {item.name || item.title}
                  </Text>
                  {item.title && item.name && (
                    <Text size="xsm" color="secondary" display="block">
                      {item.title}
                    </Text>
                  )}
                  <Text size="xsm" color="secondary" display="block">
                    {formatFullDate(item.timestamp)}
                  </Text>
                </div>
                {item.url && (
                  <Button
                    size="sm"
                    variant="secondary"
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    icon={<ExternalLink size={14} />}
                    label="Open"
                  />
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
