import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Flag, Search, ExternalLink } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { PagesData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 60;

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
  },
  searchWrap: {
    position: 'relative',
    width: {
      default: '100%',
      '@media (min-width: 640px)': '240px',
    },
  },
  searchIcon: {
    position: 'absolute',
    left: '11px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colorVars['--color-icon-secondary'],
    pointerEvents: 'none',
    display: 'flex',
  },
  searchInput: {
    width: '100%',
    height: '36px',
    paddingLeft: '34px',
    paddingRight: '12px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '13px',
    outline: 'none',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 640px)': 'repeat(2, 1fr)',
      '@media (min-width: 1024px)': 'repeat(3, 1fr)',
    },
    gap: '12px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  extLink: {
    color: {
      default: colorVars['--color-icon-secondary'],
      ':hover': colorVars['--color-accent'],
    },
    display: 'flex',
    flexShrink: 0,
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '24px',
  },
});

export default function PagesPage() {
  const { data, loading } = useArchiveData<PagesData>('pages/index.json');
  const [tab, setTab] = useState<'liked' | 'followed' | 'owned'>('liked');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const list = useMemo(() => {
    if (!data) return [];
    const src = tab === 'liked' ? data.liked : tab === 'followed' ? data.followed : data.owned;
    const q = query.trim().toLowerCase();
    return q ? src.filter(p => p.name.toLowerCase().includes(q)) : src;
  }, [data, tab, query]);

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Flag size={22} />}
        tone="orange"
        title="Pages"
        subtitle={`${formatCount(data?.liked.length || 0)} liked · ${formatCount(data?.followed.length || 0)} followed · ${formatCount(data?.owned.length || 0)} your pages`}
        tabs={[
          { id: 'liked', label: 'Liked Pages', count: formatCount(data?.liked.length || 0) },
          { id: 'followed', label: 'Followed', count: formatCount(data?.followed.length || 0) },
          { id: 'owned', label: 'Your Pages', count: formatCount(data?.owned.length || 0) },
        ]}
        activeTab={tab}
        onTabChange={next => {
          setTab(next);
          setVisible(PAGE_SIZE);
        }}
        actions={
          <div {...stylex.props(styles.searchWrap)}>
            <span {...stylex.props(styles.searchIcon)}>
              <Search size={15} />
            </span>
            <input
              type="search"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search pages..."
              aria-label="Search pages"
              {...stylex.props(styles.searchInput)}
            />
          </div>
        }
      />

      {loading ? (
        <GridSkeleton count={12} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Flag size={24} />}
          title="No pages found"
          description={query ? `No matches for "${query}".` : 'No pages in this tab.'}
        />
      ) : (
        <>
          <div {...stylex.props(styles.grid)}>
            {list.slice(0, visible).map((p, idx) => (
              <Card key={`${p.name}-${idx}`} padding={3} elevation="low">
                <div {...stylex.props(styles.row)}>
                  <Avatar name={p.name} size="md" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">
                      {p.name}
                    </Text>
                    {p.timestamp > 0 && (
                      <Text size="xsm" color="secondary" display="block">
                        {formatShortDate(p.timestamp)}
                      </Text>
                    )}
                  </div>
                  {p.url && (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Original Facebook URL"
                      {...stylex.props(styles.extLink)}
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {visible < list.length && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More (${formatCount(list.length - visible)} remaining)`}
                onClick={() => setVisible(v => v + PAGE_SIZE)}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
