import { useState, useMemo } from 'react';
import { Flag, Search, ExternalLink } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { PagesData } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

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
    <div className="max-w-[1000px] mx-auto">
      <PageHeader
        icon={<Flag className="w-6 h-6" />}
        iconBgClass="bg-orange-100 dark:bg-orange-950/50 text-orange-500"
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
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 fb-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search pages..."
              className="fb-input pl-9 pr-3"
            />
          </div>
        }
      />

      {loading ? (
        <GridSkeleton count={12} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Flag className="w-6 h-6" />}
          title="No pages found"
          description={query ? `No matches for "${query}".` : 'No pages in this tab.'}
        />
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
                    <p className="text-xs fb-muted">{formatShortDate(p.timestamp)}</p>
                  )}
                </div>
                {p.url && (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fb-muted hover:text-fb-blue transition-colors"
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
