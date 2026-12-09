import { useState, useMemo } from 'react';
import { Tv, Search } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { useAuth } from '../context/AuthContext';
import { ArchiveVideo } from '../types/archive';
import { formatFullDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';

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
    <div className="max-w-3xl mx-auto pb-16">
      <div className="fb-card p-5 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-fb-light dark:bg-fb-blue/20 text-fb-blue flex items-center justify-center">
            <Tv className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Video</h1>
            <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
              {formatCount(videos?.length || 0)} videos in your archive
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
            placeholder="Search videos..."
            className="w-full pl-9 pr-3 py-2 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
          />
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading videos...</div>
      ) : filtered.length === 0 ? (
        <div className="fb-card p-10 text-center text-fb-text-light">No videos found.</div>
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
                  <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
                    {formatFullDate(v.timestamp)}
                  </p>
                </div>
              </div>
              {(v.description || v.title) && (
                <p className="px-4 pb-3 text-sm text-fb-text dark:text-fb-dm-text whitespace-pre-wrap">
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
