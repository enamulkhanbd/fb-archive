import { useState, useMemo } from 'react';
import { UserCheck, Search, ArrowUpDown } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { FriendsData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';

type FriendsTab = 'friends' | 'followers' | 'following' | 'received' | 'sent' | 'removed';
const PAGE_SIZE = 60;

export default function FriendsPage() {
  const { data, loading } = useArchiveData<FriendsData>('friends/index.json');
  const [tab, setTab] = useState<FriendsTab>('friends');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'az'>('newest');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const tabs: Array<{ id: FriendsTab; label: string; count: number }> = [
    { id: 'friends', label: 'All Friends', count: data?.friends.length || 0 },
    { id: 'followers', label: 'Followers', count: data?.followers.length || 0 },
    { id: 'following', label: 'Following', count: data?.following.length || 0 },
    { id: 'received', label: 'Received Requests', count: data?.receivedRequests.length || 0 },
    { id: 'sent', label: 'Sent Requests', count: data?.sentRequests.length || 0 },
    { id: 'removed', label: 'Removed', count: data?.removedFriends.length || 0 },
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
    <div className="max-w-5xl mx-auto pb-16">
      <div className="fb-card p-5 mb-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-fb-light dark:bg-fb-blue/20 text-fb-blue flex items-center justify-center">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Friends</h1>
              <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
                {formatCount(data?.friends.length || 0)} friends · {formatCount(data?.followers.length || 0)} followers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-fb-text-light absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setVisible(PAGE_SIZE);
                }}
                placeholder="Search by name..."
                className="w-full pl-9 pr-3 py-2 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
              />
            </div>

            <button
              onClick={() =>
                setSort(s => (s === 'newest' ? 'oldest' : s === 'oldest' ? 'az' : 'newest'))
              }
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text flex items-center gap-1.5 shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sort === 'newest' ? 'Newest' : sort === 'oldest' ? 'Oldest' : 'A–Z'}</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pt-1 border-t border-fb-gray-hover dark:border-fb-dm-border">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setVisible(PAGE_SIZE);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text hover:bg-fb-gray-hover'
              }`}
            >
              {t.label} ({formatCount(t.count)})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading friends...</div>
      ) : list.length === 0 ? (
        <div className="fb-card p-10 text-center text-fb-text-light">No people found.</div>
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
                    <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-0.5">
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
