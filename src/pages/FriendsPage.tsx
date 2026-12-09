import { useState, useMemo } from 'react';
import { UserCheck, Search, ArrowUpDown } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { FriendsData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

type FriendsTab = 'friends' | 'followers' | 'following' | 'received' | 'sent' | 'removed';
const PAGE_SIZE = 60;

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
        : data.removedFriends;

    const q = query.trim().toLowerCase();
    const filtered = q ? source.filter(p => p.name.toLowerCase().includes(q)) : source;

    return [...filtered].sort((a, b) => {
      if (sort === 'az') return a.name.localeCompare(b.name);
      return sort === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
    });
  }, [data, tab, query, sort]);

  return (
    <div className="max-w-[1000px] mx-auto">
      <PageHeader
        icon={<UserCheck className="w-6 h-6" />}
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
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 fb-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setVisible(PAGE_SIZE);
                }}
                placeholder="Search by name..."
                className="fb-input pl-9 pr-3"
              />
            </div>
            <button
              onClick={() =>
                setSort(s => (s === 'newest' ? 'oldest' : s === 'oldest' ? 'az' : 'newest'))
              }
              className="fb-btn-secondary h-9 px-3 text-xs flex items-center gap-1.5 shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sort === 'newest' ? 'Newest' : sort === 'oldest' ? 'Oldest' : 'A–Z'}</span>
            </button>
          </>
        }
      />

      {loading ? (
        <GridSkeleton count={12} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="w-6 h-6" />}
          title="No people found"
          description={query ? `No matches for "${query}".` : 'No entries in this category.'}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {list.slice(0, visible).map((person, idx) => (
              <div
                key={`${person.name}-${person.timestamp}-${idx}`}
                className="fb-card p-3.5 flex items-center gap-3 hover:shadow-md transition-shadow"
              >
                <Avatar name={person.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[15px] text-fb-text dark:text-fb-dm-text truncate">
                    {person.name}
                  </p>
                  {person.timestamp > 0 && (
                    <p className="text-xs fb-muted mt-0.5">
                      {tab === 'friends' ? 'Friends since ' : ''}
                      {formatShortDate(person.timestamp)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {visible < list.length && (
            <div className="text-center mt-6">
              <button
                onClick={() => setVisible(v => v + PAGE_SIZE)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More ({formatCount(list.length - visible)} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
