import { useState, useMemo } from 'react';
import { Flag, Search, ExternalLink } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { PagesData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';

const PAGE_SIZE = 60;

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
    <div className="max-w-5xl mx-auto pb-16">
      <div className="fb-card p-5 mb-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-orange-100 dark:bg-orange-950/50 text-orange-500 flex items-center justify-center">
              <Flag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Pages</h1>
              <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
                {formatCount(data?.liked.length || 0)} liked · {formatCount(data?.followed.length || 0)} followed · {formatCount(data?.owned.length || 0)} your pages
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-fb-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search pages..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-1 border-t border-fb-gray-hover dark:border-fb-dm-border">
          {([
            { id: 'liked', label: `Liked Pages (${formatCount(data?.liked.length || 0)})` },
            { id: 'followed', label: `Followed (${formatCount(data?.followed.length || 0)})` },
            { id: 'owned', label: `Your Pages (${formatCount(data?.owned.length || 0)})` },
          ] as const).map(t => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setVisible(PAGE_SIZE);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading pages...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {list.slice(0, visible).map((p, idx) => (
              <div key={`${p.name}-${idx}`} className="fb-card p-3.5 flex items-center gap-3">
                <Avatar name={p.name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-fb-text dark:text-fb-dm-text truncate">
                    {p.name}
                  </p>
                  {p.timestamp > 0 && (
                    <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
                      {formatShortDate(p.timestamp)}
                    </p>
                  )}
                </div>
                {p.url && (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-fb-text-light hover:text-fb-blue"
                    title="Original Facebook URL"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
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
