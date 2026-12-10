import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Sparkles } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { ArchiveStory } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 40;

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(2, 1fr)',
      '@media (min-width: 640px)': 'repeat(3, 1fr)',
      '@media (min-width: 768px)': 'repeat(4, 1fr)',
      '@media (min-width: 1024px)': 'repeat(5, 1fr)',
    },
    gap: '12px',
  },
  storyBtn: {
    position: 'relative',
    aspectRatio: '9 / 16',
    borderRadius: radiusVars['--radius-page'],
    overflow: 'hidden',
    backgroundColor: '#000000',
    boxShadow: shadowVars['--shadow-low'],
    borderWidth: 0,
    padding: 0,
    cursor: 'pointer',
  },
  media: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  scrim: {
    position: 'absolute',
    inset: 0,
    backgroundImage: 'linear-gradient(to top, rgba(0, 0, 0, 0.78), transparent 55%)',
  },
  dateLabel: {
    position: 'absolute',
    bottom: '10px',
    left: '10px',
    right: '10px',
    textAlign: 'left',
    fontSize: '12px',
    fontWeight: 600,
    color: '#FFFFFF',
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '24px',
  },
});

export default function StoriesPage() {
  const { data: stories, loading } = useArchiveData<ArchiveStory[]>('media/stories.json');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const list = stories || [];
  const shown = list.slice(0, visible);

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Sparkles size={22} />}
        tone="pink"
        title="Stories Archive"
        subtitle={`${formatCount(list.length)} archived stories`}
      />

      {loading ? (
        <GridSkeleton count={10} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Sparkles size={24} />} title="No archived stories" />
      ) : (
        <>
          <div {...stylex.props(styles.grid)}>
            {shown.map((st, idx) => (
              <button
                key={st.id}
                type="button"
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
                {...stylex.props(styles.storyBtn)}
              >
                {st.type === 'video' ? (
                  <video src={st.uri} muted preload="metadata" {...stylex.props(styles.media)} />
                ) : (
                  <img src={st.uri} alt="Archived story" loading="lazy" {...stylex.props(styles.media)} />
                )}
                <div {...stylex.props(styles.scrim)} />
                <span {...stylex.props(styles.dateLabel)}>{formatShortDate(st.timestamp)}</span>
              </button>
            ))}
          </div>

          {visible < list.length && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More Stories (${formatCount(list.length - visible)} remaining)`}
                onClick={() => setVisible(c => c + PAGE_SIZE)}
              />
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
