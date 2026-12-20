import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { UserCheck, Search, ArrowUpDown } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { FriendsData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

type FriendsTab = 'friends' | 'followers' | 'following' | 'received' | 'sent' | 'rejected' | 'removed';
const PAGE_SIZE = 60;

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
  },
  searchWrap: {
    position: 'relative',
    flex: 1,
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
  personRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  loadMoreWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '24px',
  },
});

export default function FriendsPage() {
  const { data, loading } = useArchiveData<FriendsData>('friends/index.json');
  const [tab, setTab] = useState<FriendsTab>('friends');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'az'>('newest');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const tabs = [
    { id: 'friends' as const, label: 'All Friends', count: formatCount(data?.friends.length || 0) },
    { id: 'followers' as const, label: 'Followers', count: formatCount(data?.followers.length || 0) },
    { id: 'following' as const, label: 'Following', count: formatCount(data?.following.length || 0) },
    { id: 'received' as const, label: 'Received', count: formatCount(data?.receivedRequests.length || 0) },
    { id: 'sent' as const, label: 'Sent', count: formatCount(data?.sentRequests.length || 0) },
    { id: 'rejected' as const, label: 'Rejected', count: formatCount(data?.rejectedRequests.length || 0) },
    { id: 'removed' as const, label: 'Removed', count: formatCount(data?.removedFriends.length || 0) },
  ];

  const list = useMemo(() => {
    if (!data) return [];
    const source =
      tab === 'friends'
        ? data.friends
        : tab === 'followers'
        ? data.followers
        : tab === 'following'
        ? data.following
        : tab === 'received'
        ? data.receivedRequests
        : tab === 'sent'
        ? data.sentRequests
        : tab === 'rejected'
        ? data.rejectedRequests
        : data.removedFriends;

    const q = query.trim().toLowerCase();
    const filtered = q ? source.filter(p => p.name.toLowerCase().includes(q)) : source;

    return [...filtered].sort((a, b) => {
      if (sort === 'az') return a.name.localeCompare(b.name);
      return sort === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
    });
  }, [data, tab, query, sort]);

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<UserCheck size={22} />}
        tone="blue"
        title="Friends"
        subtitle={`${formatCount(data?.friends.length || 0)} friends · ${formatCount(data?.followers.length || 0)} followers`}
        tabs={tabs}
        activeTab={tab}
        onTabChange={next => {
          setTab(next);
          setVisible(PAGE_SIZE);
        }}
        actions={
          <>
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
                placeholder="Search by name..."
                aria-label="Search by name"
                {...stylex.props(styles.searchInput)}
              />
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<ArrowUpDown size={14} />}
              label={sort === 'newest' ? 'Newest' : sort === 'oldest' ? 'Oldest' : 'A–Z'}
              onClick={() =>
                setSort(s => (s === 'newest' ? 'oldest' : s === 'oldest' ? 'az' : 'newest'))
              }
            />
          </>
        }
      />

      {loading ? (
        <GridSkeleton count={12} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<UserCheck size={24} />}
          title="No people found"
          description={query ? `No matches for "${query}".` : 'No entries in this category.'}
        />
      ) : (
        <>
          <div {...stylex.props(styles.grid)}>
            {list.slice(0, visible).map((person, idx) => (
              <Card key={`${person.name}-${person.timestamp}-${idx}`} padding={3} elevation="low">
                <div {...stylex.props(styles.personRow)}>
                  <Avatar name={person.name} size="lg" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Text size="base" weight="semibold" color="primary" maxLines={1} display="block">
                      {person.name}
                    </Text>
                    {person.timestamp > 0 && (
                      <Text size="xsm" color="secondary" display="block">
                        {tab === 'friends' ? 'Friends since ' : ''}
                        {formatShortDate(person.timestamp)}
                      </Text>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {visible < list.length && (
            <div {...stylex.props(styles.loadMoreWrap)}>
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
