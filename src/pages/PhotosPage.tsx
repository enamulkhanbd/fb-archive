import { useState, useEffect, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { ArrowLeft, FolderOpen, Image as ImageIcon } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import { useUserPosts } from '../hooks/useUserPosts';
import type { ArchiveAlbum, ArchivePhoto } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import PageHeader from '../components/ui/PageHeader';
import { GridSkeleton, EmptyState } from '../components/ui/Skeleton';

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
  },
  photoGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(3, 1fr)',
      '@media (min-width: 768px)': 'repeat(4, 1fr)',
      '@media (min-width: 1024px)': 'repeat(5, 1fr)',
    },
    gap: {
      default: '2px',
      '@media (min-width: 768px)': '6px',
    },
  },
  photoTile: {
    position: 'relative',
    aspectRatio: '1 / 1',
    borderRadius: {
      default: '2px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
    cursor: 'pointer',
  },
  photoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  photoDateBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: '6px',
    backgroundImage: 'linear-gradient(to top, rgba(0, 0, 0, 0.72), transparent)',
    fontSize: '11px',
    color: '#FFFFFF',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  albumGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(2, 1fr)',
      '@media (min-width: 640px)': 'repeat(3, 1fr)',
      '@media (min-width: 768px)': 'repeat(4, 1fr)',
    },
    gap: '14px',
  },
  albumBtn: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    textAlign: 'left',
    cursor: 'pointer',
    width: '100%',
  },
  albumCover: {
    aspectRatio: '1 / 1',
    backgroundColor: colorVars['--color-background-muted'],
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: colorVars['--color-icon-secondary'],
  },
  albumDetailStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  albumDetailHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  albumDetailGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(2, 1fr)',
      '@media (min-width: 640px)': 'repeat(3, 1fr)',
      '@media (min-width: 768px)': 'repeat(4, 1fr)',
    },
    gap: '8px',
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '20px',
  },
});

export default function PhotosPage() {
  const [tab, setTab] = useState<'photos' | 'albums'>('photos');
  const [selectedAlbum, setSelectedAlbum] = useState<ArchiveAlbum | null>(null);
  const [page, setPage] = useState(1);
  const [photos, setPhotos] = useState<ArchivePhoto[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: photosIndex } = useArchiveData<{ total: number; totalPages: number }>('media/photos-index.json');
  const { posts: userPosts } = useUserPosts();
  const { data: albums, loading: albumsLoading } = useArchiveData<ArchiveAlbum[]>(
    tab === 'albums' ? 'media/albums.json' : null
  );

  const userPhotos = useMemo<ArchivePhoto[]>(() => {
    const out: ArchivePhoto[] = [];
    for (const p of userPosts) {
      for (const m of p.media || []) {
        if (m.type === 'photo') {
          out.push({
            uri: m.uri,
            timestamp: m.timestamp || p.timestamp,
            description: m.description || p.text.slice(0, 120),
            album: 'Your Posts',
          });
        }
      }
    }
    return out;
  }, [userPosts]);

  const mergedPhotos = useMemo(() => {
    if (userPhotos.length === 0) return photos;
    const seen = new Set(userPhotos.map(p => p.uri));
    return [...userPhotos, ...photos.filter(p => !seen.has(p.uri))];
  }, [userPhotos, photos]);

  useEffect(() => {
    let cancelled = false;
    setLoadingMore(true);
    fetchArchiveJson<ArchivePhoto[]>(`media/photos-page-${page}.json`)
      .then(batch => {
        if (cancelled) return;
        setPhotos(prev => (page === 1 ? batch : [...prev, ...batch]));
      })
      .finally(() => {
        if (!cancelled) setLoadingMore(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const hasMore = photosIndex ? page < photosIndex.totalPages : false;

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<ImageIcon size={22} />}
        tone="green"
        title="Photos"
        subtitle={`${formatCount((photosIndex?.total || 0) + userPhotos.length)} photos across your archive`}
        tabs={[
          { id: 'photos', label: 'Your Photos', icon: <ImageIcon size={16} /> },
          { id: 'albums', label: 'Albums', icon: <FolderOpen size={16} /> },
        ]}
        activeTab={tab}
        onTabChange={next => {
          setTab(next);
          setSelectedAlbum(null);
        }}
      />

      {tab === 'photos' && (
        <>
          <Card padding={3} elevation="low">
            <div {...stylex.props(styles.photoGrid)}>
              {mergedPhotos.map((ph, idx) => (
                <div
                  key={`${ph.uri}-${idx}`}
                  onClick={() =>
                    setLightbox({
                      items: mergedPhotos.map(p => ({
                        uri: p.uri,
                        type: 'photo',
                        caption: p.description || p.album,
                        timestamp: p.timestamp,
                      })),
                      index: idx,
                    })
                  }
                  {...stylex.props(styles.photoTile)}
                >
                  <img
                    src={ph.uri}
                    alt={ph.description || 'Photo'}
                    loading="lazy"
                    {...stylex.props(styles.photoImg)}
                    onError={e => {
                      (e.target as HTMLImageElement).src =
                        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"%3E%3Crect fill="%23333" width="200" height="200"/%3E%3C/svg%3E';
                    }}
                  />
                  <div {...stylex.props(styles.photoDateBar)}>{formatShortDate(ph.timestamp)}</div>
                </div>
              ))}
            </div>
          </Card>

          {hasMore && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                isLoading={loadingMore}
                label={
                  loadingMore
                    ? 'Loading...'
                    : `Load More Photos (${mergedPhotos.length} / ${formatCount(
                        (photosIndex?.total || 0) + userPhotos.length
                      )})`
                }
                onClick={() => setPage(p => p + 1)}
              />
            </div>
          )}
        </>
      )}

      {tab === 'albums' && !selectedAlbum && (
        albumsLoading ? (
          <GridSkeleton count={8} />
        ) : !albums || albums.length === 0 ? (
          <EmptyState icon={<FolderOpen size={24} />} title="No albums found" />
        ) : (
          <div {...stylex.props(styles.albumGrid)}>
            {albums.map(album => (
              <button
                key={album.id}
                type="button"
                onClick={() => setSelectedAlbum(album)}
                {...stylex.props(styles.albumBtn)}
              >
                <Card padding={0} elevation="low" style={{ overflow: 'hidden' }}>
                  <div {...stylex.props(styles.albumCover)}>
                    {album.coverPhoto ? (
                      <img
                        src={album.coverPhoto}
                        alt={album.name}
                        loading="lazy"
                        {...stylex.props(styles.photoImg)}
                      />
                    ) : (
                      <FolderOpen size={40} />
                    )}
                  </div>
                  <div style={{ padding: '12px' }}>
                    <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">
                      {album.name}
                    </Text>
                    <Text size="xsm" color="secondary" display="block">
                      {album.photoCount} {album.photoCount === 1 ? 'item' : 'items'}
                    </Text>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'albums' && selectedAlbum && (
        <div {...stylex.props(styles.albumDetailStack)}>
          <Card padding={4} elevation="low">
            <div {...stylex.props(styles.albumDetailHeader)}>
              <Button
                label="Back to albums"
                variant="secondary"
                isIconOnly
                icon={<ArrowLeft size={18} />}
                onClick={() => setSelectedAlbum(null)}
              />
              <div>
                <Heading level={2} weight="bold">
                  {selectedAlbum.name}
                </Heading>
                <Text size="xsm" color="secondary">
                  {selectedAlbum.photoCount} photos
                  {selectedAlbum.description ? ` · ${selectedAlbum.description}` : ''}
                </Text>
              </div>
            </div>
          </Card>

          <Card padding={3} elevation="low">
            <div {...stylex.props(styles.albumDetailGrid)}>
              {selectedAlbum.photos.map((ph, idx) => (
                <div
                  key={ph.id}
                  onClick={() =>
                    setLightbox({
                      items: selectedAlbum.photos.map(p => ({
                        uri: p.uri,
                        type: 'photo',
                        caption: p.description || p.title || selectedAlbum.name,
                        timestamp: p.timestamp,
                      })),
                      index: idx,
                    })
                  }
                  {...stylex.props(styles.photoTile)}
                >
                  <img
                    src={ph.uri}
                    alt={ph.description || selectedAlbum.name}
                    loading="lazy"
                    {...stylex.props(styles.photoImg)}
                  />
                </div>
              ))}
            </div>
          </Card>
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
