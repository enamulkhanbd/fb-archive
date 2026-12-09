import { useState, useMemo, FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Users, FileText, UserCheck, MessageCircle, Flag } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { SearchIndex } from '../types/archive';
import { formatShortDate, formatDateMs, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

type SearchTab = 'all' | 'posts' | 'groupPosts' | 'groups' | 'friends' | 'threads' | 'pages';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') || '';
  const [input, setInput] = useState(initialQuery);
  const [tab, setTab] = useState<SearchTab>('all');

  const { data: index, loading } = useArchiveData<SearchIndex>('search/index.json');
  const q = initialQuery.trim().toLowerCase();

  const results = useMemo(() => {
    if (!index || !q) {
      return { posts: [], groupPosts: [], groups: [], friends: [], threads: [], pages: [] };
    }
    return {
      posts: index.posts.filter(p => p.s.toLowerCase().includes(q)),
      groupPosts: index.groupPosts.filter(
        p => p.s.toLowerCase().includes(q) || p.g.toLowerCase().includes(q)
      ),
      groups: index.groups.filter(g => g.n.toLowerCase().includes(q)),
      friends: index.friends.filter(f => f.n.toLowerCase().includes(q)),
      threads: index.threads.filter(
        t => t.n.toLowerCase().includes(q) || t.p.toLowerCase().includes(q)
      ),
      pages: index.pages.filter(p => p.n.toLowerCase().includes(q)),
    };
  }, [index, q]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  };

  const totalResults =
    results.posts.length +
    results.groupPosts.length +
    results.groups.length +
    results.friends.length +
    results.threads.length +
    results.pages.length;

  return (
    <div className="max-w-[1000px] mx-auto space-y-4">
      <div className="fb-card px-5 pt-5 pb-0 overflow-hidden">
        <form onSubmit={handleSubmit} className={`flex gap-2 ${q ? 'pb-4' : 'pb-5'}`}>
          <div className="relative flex-1">
            <Search className="w-4 h-4 fb-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Search posts, groups, friends, Messenger, pages..."
              className="fb-input !h-10 pl-10 pr-4"
            />
          </div>
          <button type="submit" className="fb-btn-primary rounded-full px-6">
            Search
          </button>
        </form>

        {q && (
          <div className="flex gap-1 overflow-x-auto border-t fb-divider pt-1 -mx-1 px-1">
            {([
              { id: 'all', label: 'All', count: formatCount(totalResults) },
              { id: 'posts', label: 'Posts', count: results.posts.length },
              { id: 'groupPosts', label: 'Group Posts', count: results.groupPosts.length },
              { id: 'groups', label: 'Groups', count: results.groups.length },
              { id: 'friends', label: 'Friends', count: results.friends.length },
              { id: 'threads', label: 'Chats', count: results.threads.length },
              { id: 'pages', label: 'Pages', count: results.pages.length },
            ] as const).map(t => {
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative px-3.5 py-3 text-sm font-semibold rounded-lg transition-colors shrink-0 flex items-center gap-1.5 ${
                    isActive
                      ? 'text-fb-blue'
                      : 'fb-muted hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                        : 'bg-fb-gray dark:bg-fb-dm-hover fb-muted'
                    }`}
                  >
                    {t.count}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-[3px] bg-fb-blue rounded-t-full" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!q ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="Search your entire archive"
          description="Type any keyword in English or Bengali to search across posts, group posts, groups, friends, chats, and pages."
        />
      ) : loading ? (
        <PostSkeleton count={3} />
      ) : totalResults === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title={`No results for "${initialQuery}"`}
          description="Try a different keyword or spelling."
        />
      ) : (
        <div className="space-y-4">
          {/* Friends */}
          {(tab === 'all' || tab === 'friends') && results.friends.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-fb-blue" /> Friends ({results.friends.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {results.friends.slice(0, tab === 'all' ? 6 : 60).map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2.5 rounded-lg bg-fb-gray/70 dark:bg-fb-dm-hover/60"
                  >
                    <Avatar name={f.n} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{f.n}</p>
                      <p className="text-xs fb-muted">{formatShortDate(f.t)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Groups */}
          {(tab === 'all' || tab === 'groups') && results.groups.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <Users className="w-5 h-5 text-fb-blue" /> Groups ({results.groups.length})
              </h2>
              <div className="space-y-1.5">
                {results.groups.slice(0, tab === 'all' ? 6 : 60).map(g => (
                  <Link
                    key={g.sl}
                    to={`/groups/${g.sl}`}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover transition-colors"
                  >
                    <span className="font-semibold text-sm">{g.n}</span>
                    <span className="text-xs fb-muted">
                      {g.pc} posts · {g.cc} comments
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Messenger Threads */}
          {(tab === 'all' || tab === 'threads') && results.threads.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-fb-blue" /> Messenger ({results.threads.length})
              </h2>
              <div className="space-y-1.5">
                {results.threads.slice(0, tab === 'all' ? 6 : 50).map(t => (
                  <Link
                    key={t.id}
                    to={`/messenger/${encodeURIComponent(t.id)}`}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover transition-colors"
                  >
                    <Avatar name={t.n} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">{t.n}</p>
                      <p className="text-xs fb-muted truncate">{t.p}</p>
                    </div>
                    <span className="text-[11px] fb-muted shrink-0">{formatDateMs(t.t)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Posts */}
          {(tab === 'all' || tab === 'posts') && results.posts.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <FileText className="w-5 h-5 text-fb-blue" /> Posts ({results.posts.length})
              </h2>
              <div className="space-y-2.5">
                {results.posts.slice(0, tab === 'all' ? 10 : 80).map(p => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg bg-fb-gray/70 dark:bg-fb-dm-hover/60"
                  >
                    <p className="text-xs font-semibold text-fb-blue mb-1">
                      {formatShortDate(p.t)}
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{p.s}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Group Posts */}
          {(tab === 'all' || tab === 'groupPosts') && results.groupPosts.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <Users className="w-5 h-5 text-fb-blue" /> Group Posts ({results.groupPosts.length})
              </h2>
              <div className="space-y-2.5">
                {results.groupPosts.slice(0, tab === 'all' ? 10 : 80).map(p => (
                  <Link
                    key={p.id}
                    to={`/groups/${p.gs}`}
                    className="block p-3 rounded-lg bg-fb-gray/70 dark:bg-fb-dm-hover/60 hover:bg-fb-gray-hover dark:hover:bg-fb-dm-hover transition-colors"
                  >
                    <p className="text-xs font-semibold text-fb-blue mb-1">
                      {p.g} · {formatShortDate(p.t)}
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{p.s}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Pages */}
          {(tab === 'all' || tab === 'pages') && results.pages.length > 0 && (
            <div className="fb-card p-4">
              <h2 className="font-bold text-base mb-3 flex items-center gap-2">
                <Flag className="w-5 h-5 text-orange-500" /> Pages ({results.pages.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {results.pages.slice(0, tab === 'all' ? 15 : 100).map((p, i) => (
                  <span key={i} className="fb-pill">
                    {p.n}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
