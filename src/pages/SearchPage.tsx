import { useState, useMemo, FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Users, FileText, UserCheck, MessageCircle, Flag } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { SearchIndex } from '../types/archive';
import { formatShortDate, formatDateMs, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';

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
    <div className="max-w-4xl mx-auto pb-16 space-y-4">
      <div className="fb-card p-5 space-y-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-fb-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Search posts, groups, friends, Messenger, pages..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
            />
          </div>
          <button type="submit" className="fb-btn-primary rounded-full px-6">
            Search
          </button>
        </form>

        {q && (
          <div className="flex gap-1.5 overflow-x-auto pt-1 border-t border-fb-gray-hover dark:border-fb-dm-border">
            {([
              { id: 'all', label: `All (${formatCount(totalResults)})` },
              { id: 'posts', label: `Posts (${results.posts.length})` },
              { id: 'groupPosts', label: `Group Posts (${results.groupPosts.length})` },
              { id: 'groups', label: `Groups (${results.groups.length})` },
              { id: 'friends', label: `Friends (${results.friends.length})` },
              { id: 'threads', label: `Chats (${results.threads.length})` },
              { id: 'pages', label: `Pages (${results.pages.length})` },
            ] as const).map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                  tab === t.id
                    ? 'bg-fb-blue text-white'
                    : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!q ? (
        <div className="fb-card p-10 text-center text-fb-text-light">
          Type a keyword (English or Bengali) to search across your entire Facebook archive.
        </div>
      ) : loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading search index...</div>
      ) : totalResults === 0 ? (
        <div className="fb-card p-10 text-center text-fb-text-light">
          No results found for &ldquo;{initialQuery}&rdquo;.
        </div>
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
                  <div key={i} className="flex items-center gap-3 p-2 rounded-xl bg-fb-gray/60 dark:bg-fb-dm-hover/60">
                    <Avatar name={f.n} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{f.n}</p>
                      <p className="text-xs text-fb-text-light">{formatShortDate(f.t)}</p>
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
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-fb-gray dark:hover:bg-fb-dm-hover"
                  >
                    <span className="font-semibold text-sm">{g.n}</span>
                    <span className="text-xs text-fb-text-light">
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
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-fb-gray dark:hover:bg-fb-dm-hover"
                  >
                    <Avatar name={t.n} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">{t.n}</p>
                      <p className="text-xs text-fb-text-light truncate">{t.p}</p>
                    </div>
                    <span className="text-[11px] text-fb-text-light shrink-0">{formatDateMs(t.t)}</span>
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
                  <div key={p.id} className="p-3 rounded-xl bg-fb-gray/70 dark:bg-fb-dm-hover/60">
                    <p className="text-xs font-semibold text-fb-blue mb-1">{formatShortDate(p.t)}</p>
                    <p className="text-sm whitespace-pre-wrap">{p.s}</p>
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
                    className="block p-3 rounded-xl bg-fb-gray/70 dark:bg-fb-dm-hover/60 hover:bg-fb-gray-hover dark:hover:bg-fb-dm-hover"
                  >
                    <p className="text-xs font-semibold text-fb-blue mb-1">
                      {p.g} · {formatShortDate(p.t)}
                    </p>
                    <p className="text-sm whitespace-pre-wrap">{p.s}</p>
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
                  <span key={i} className="px-3 py-1.5 rounded-full text-xs font-medium bg-fb-gray dark:bg-fb-dm-hover">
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
