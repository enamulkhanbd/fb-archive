import { useState } from 'react';
import { Clock, Calendar } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { ArchivePost } from '../types/archive';
import { formatMonthName } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';

export default function MemoriesPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [day, setDay] = useState(now.getDate());
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: onThisDay, loading } = useArchiveData<Record<string, ArchivePost[]>>(
    'posts/on-this-day.json'
  );

  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const memories = onThisDay?.[key] || [];

  return (
    <div className="max-w-[680px] mx-auto pb-16">
      <div className="fb-card overflow-hidden mb-4">
        <div className="bg-gradient-to-r from-blue-600 via-fb-blue to-sky-500 p-6 text-white">
          <div className="flex items-center gap-2 text-white/90 text-xs font-semibold uppercase tracking-wider mb-1">
            <Clock className="w-4 h-4" />
            <span>On This Day</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {formatMonthName(month)} {day}
          </h1>
          <p className="text-sm text-white/90 mt-1">
            {memories.length} {memories.length === 1 ? 'memory' : 'memories'} across the years
          </p>
        </div>

        {/* Date Picker */}
        <div className="p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-fb-text-light dark:text-fb-dm-text-light flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-fb-blue" />
            Browse any date:
          </span>
          <select
            value={month}
            onChange={e => setMonth(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-fb-gray dark:bg-fb-dm-hover text-sm font-medium focus:outline-none focus:ring-2 focus:ring-fb-blue"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>
                {formatMonthName(m)}
              </option>
            ))}
          </select>
          <select
            value={day}
            onChange={e => setDay(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-fb-gray dark:bg-fb-dm-hover text-sm font-medium focus:outline-none focus:ring-2 focus:ring-fb-blue"
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              const t = new Date();
              setMonth(t.getMonth() + 1);
              setDay(t.getDate());
            }}
            className="fb-btn-secondary text-xs py-1.5 px-3"
          >
            Today
          </button>
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading memories...</div>
      ) : memories.length === 0 ? (
        <div className="fb-card p-10 text-center text-fb-text-light dark:text-fb-dm-text-light">
          No posts found for {formatMonthName(month)} {day}. Try picking another date above!
        </div>
      ) : (
        <div className="space-y-4">
          {memories.map(post => {
            const year = new Date(post.timestamp * 1000).getUTCFullYear();
            const yearsAgo = now.getFullYear() - year;
            return (
              <div key={post.id}>
                <div className="text-xs font-bold uppercase tracking-wider text-fb-blue px-2 mb-1.5">
                  {year} {yearsAgo > 0 ? `· ${yearsAgo} ${yearsAgo === 1 ? 'year' : 'years'} ago` : ''}
                </div>
                <PostCard
                  post={post}
                  onOpenLightbox={(items, index) => setLightbox({ items, index })}
                />
              </div>
            );
          })}
        </div>
      )}

      {lightbox && (
        <MediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onChangeIndex={index => setLightbox(prev => (prev ? { ...prev, index } : null))}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
