import { useState, useMemo } from 'react';
import { Tv, Search } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { useAuth } from '../context/AuthContext';
import { ArchiveVideo } from '../types/archive';
import { formatFullDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 12;

export default function WatchPage() {
  const { manifest } = useAuth();
  const { data: videos, loading } = useArchiveData<ArchiveVideo[]>('media/videos.json');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = videos || [];
    if (!q) return list;
    return list.filter(
      v => v.description.toLowerCase().includes(q) || v.title.toLowerCase().includes(q)
    );
  }, [videos, query]);

  return (
    <div className="max-w-[680px] mx-auto">
      <PageHeader
        icon={<Tv className="w-6 h-6" />}
        iconBgClass="bg-cyan-100 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400"
        title="Video"
        subtitle={`${formatCount(videos?.length || 0)} videos in your archive`}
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
              placeholder="Search videos..."
              className="fb-input pl-9 pr-3"
            />
          </div>
        }
      />

      {loading ? (
        <PostSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Tv className="w-6 h-6" />}
          title="No videos found"
          description={query ? `No videos matching "${query}".` : 'No videos archived.'}
        />
      ) : (
        <div className="space-y-4">
          {filtered.slice(0, visible).map(v => (
            <article key={v.id} className="fb-card overflow-hidden">
              <div className="p-4 flex items-center gap-3">
                <Avatar
                  src={manifest?.profile.avatar}
                  name={manifest?.profile.name || 'Enamul Khan'}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-fb-text dark:text-fb-dm-text">
                    {manifest?.profile.name}
                  </p>
                  <p className="text-xs fb-muted">{formatFullDate(v.timestamp)}</p>
                </div>
              </div>
              {(v.description || v.title) && (
                <p className="px-4 pb-3 text-[15px] leading-[1.6] text-fb-text dark:text-fb-dm-text whitespace-pre-wrap">
                  {v.description || v.title}
                </p>
              )}
              <div className="bg-black">
                <video
                  src={v.uri}
                  controls
                  preload="metadata"
                  className="w-full max-h-[540px] mx-auto"
                />
              </div>
            </article>
          ))}

          {visible < filtered.length && (
            <div className="text-center pt-2">
              <button
                onClick={() => setVisible(c => c + PAGE_SIZE)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More Videos ({filtered.length - visible} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
