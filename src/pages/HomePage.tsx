import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Sparkles, ArrowUpDown, Image as ImageIcon, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import { ArchivePost, ArchiveStory } from '../types/archive';
import { formatMonthName, formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 20;

export default function HomePage() {
  const { manifest } = useAuth();
  const years = useMemo(() => manifest?.years || [], [manifest]);

  const [selectedYear, setSelectedYear] = useState<string>(() => years[0]?.year || '');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [onlyMedia, setOnlyMedia] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  useEffect(() => {
    if (!selectedYear && years.length > 0) {
      setSelectedYear(years[0].year);
    }
  }, [years, selectedYear]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedYear, selectedMonth, sortOrder, onlyMedia]);

  const { data: yearPosts, loading } = useArchiveData<ArchivePost[]>(
    selectedYear ? `posts/years/${selectedYear}.json` : null
  );
  const { data: stories } = useArchiveData<ArchiveStory[]>('media/stories.json');

  const currentYearMeta = years.find(y => y.year === selectedYear);

  const filteredPosts = useMemo(() => {
    let list = yearPosts || [];
    if (selectedMonth > 0) {
      list = list.filter(p => new Date(p.timestamp * 1000).getUTCMonth() + 1 === selectedMonth);
    }
    if (onlyMedia) {
      list = list.filter(p => p.media && p.media.length > 0);
    }
    return [...list].sort((a, b) =>
      sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp
    );
  }, [yearPosts, selectedMonth, onlyMedia, sortOrder]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const recentStories = (stories || []).slice(0, 12);

  return (
    <div className="max-w-[680px] mx-auto">
      {/* Stories Strip (Present-Day Facebook Style) */}
      {recentStories.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-sm font-semibold fb-muted flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-fb-blue" />
              <span>Stories Archive</span>
            </h2>
            <Link to="/stories" className="text-xs font-semibold text-fb-blue hover:underline">
              See all {formatCount(stories?.length || 0)}
            </Link>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2">
            {recentStories.map((st, idx) => (
              <button
                key={st.id}
                onClick={() =>
                  setLightbox({
                    items: recentStories.map(s => ({
                      uri: s.uri,
                      type: s.type,
                      caption: s.title,
                      timestamp: s.timestamp,
                    })),
                    index: idx,
                  })
                }
                className="relative w-28 h-48 rounded-xl overflow-hidden shrink-0 bg-black group shadow-fb-card"
              >
                {st.type === 'video' ? (
                  <video
                    src={st.uri}
                    muted
                    preload="metadata"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <img
                    src={st.uri}
                    alt="Story"
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                <div className="absolute top-2.5 left-2.5 rounded-full ring-2 ring-fb-blue p-0.5 bg-white dark:bg-fb-dm-card">
                  <Avatar
                    src={manifest?.profile.avatar}
                    name={manifest?.profile.name || 'Enamul Khan'}
                    size="xs"
                  />
                </div>
                <div className="absolute bottom-2 left-2 right-2 text-left text-[11px] font-semibold text-white leading-tight">
                  {formatShortDate(st.timestamp)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Jump-to-Year & Month Filter Card */}
      <div className="fb-card p-3.5 mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-fb-blue" />
            <span className="font-semibold text-sm text-fb-text dark:text-fb-dm-text">
              Jump to Year
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setOnlyMedia(m => !m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                onlyMedia
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text hover:bg-fb-gray-hover dark:hover:bg-fb-dm-border'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>With Media</span>
            </button>

            <button
              onClick={() => setSortOrder(s => (s === 'newest' ? 'oldest' : 'newest'))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text hover:bg-fb-gray-hover dark:hover:bg-fb-dm-border flex items-center gap-1.5 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
            </button>
          </div>
        </div>

        {/* Year Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {years.map(y => (
            <button
              key={y.year}
              onClick={() => {
                setSelectedYear(y.year);
                setSelectedMonth(0);
              }}
              className={
                selectedYear === y.year
                  ? 'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors bg-fb-blue text-white'
                  : 'fb-pill'
              }
            >
              {y.year} <span className="opacity-75">({y.count})</span>
            </button>
          ))}
        </div>

        {/* Month Filter */}
        {currentYearMeta && currentYearMeta.months.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto pt-2 border-t fb-divider">
            <button
              onClick={() => setSelectedMonth(0)}
              className={selectedMonth === 0 ? 'fb-pill-active' : 'fb-pill'}
            >
              All Months
            </button>
            {currentYearMeta.months.map(m => (
              <button
                key={m}
                onClick={() => setSelectedMonth(m)}
                className={selectedMonth === m ? 'fb-pill-active' : 'fb-pill'}
              >
                {formatMonthName(m)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feed List */}
      {loading ? (
        <PostSkeleton count={3} />
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No posts found"
          description="Try switching to another year, month, or clearing the media filter."
        />
      ) : (
        <>
          <p className="text-xs fb-muted mb-3 px-1">
            Showing {visiblePosts.length} of {formatCount(filteredPosts.length)} posts in {selectedYear}
            {selectedMonth > 0 ? ` · ${formatMonthName(selectedMonth)}` : ''}
          </p>

          {visiblePosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onOpenLightbox={(items, index) => setLightbox({ items, index })}
            />
          ))}

          {visibleCount < filteredPosts.length && (
            <div className="text-center mt-4">
              <button
                onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More ({formatCount(filteredPosts.length - visibleCount)} remaining in {selectedYear})
              </button>
            </div>
          )}
        </>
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
