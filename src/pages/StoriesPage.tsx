import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { ArchiveStory } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 40;

export default function StoriesPage() {
  const { data: stories, loading } = useArchiveData<ArchiveStory[]>('media/stories.json');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const list = stories || [];
  const shown = list.slice(0, visible);

  return (
    <div className="max-w-[1000px] mx-auto">
      <PageHeader
        icon={<Sparkles className="w-6 h-6" />}
        iconBgClass="bg-pink-100 dark:bg-pink-950/50 text-pink-500"
        title="Stories Archive"
        subtitle={`${formatCount(list.length)} archived stories`}
      />

      {loading ? (
        <GridSkeleton count={10} cols="grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" />
      ) : list.length === 0 ? (
        <EmptyState icon={<Sparkles className="w-6 h-6" />} title="No archived stories" />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {shown.map((st, idx) => (
              <button
                key={st.id}
                onClick={() =>
                  setLightbox({
                    items: shown.map(s => ({
                      uri: s.uri,
                      type: s.type,
                      caption: s.title,
                      timestamp: s.timestamp,
                    })),
                    index: idx,
                  })
                }
                className="relative aspect-[9/16] rounded-xl overflow-hidden bg-black group shadow-fb-card"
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
                    alt="Archived story"
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <span className="absolute bottom-2.5 left-2.5 right-2.5 text-left text-xs font-semibold text-white">
                  {formatShortDate(st.timestamp)}
                </span>
              </button>
            ))}
          </div>

          {visible < list.length && (
            <div className="text-center mt-6">
              <button
                onClick={() => setVisible(c => c + PAGE_SIZE)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More Stories ({formatCount(list.length - visible)} remaining)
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
