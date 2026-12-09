import { useState, useEffect } from 'react';
import { ArrowLeft, FolderOpen, Image as ImageIcon } from 'lucide-react';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import { ArchiveAlbum, ArchivePhoto } from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';

export default function PhotosPage() {
  const [tab, setTab] = useState<'photos' | 'albums'>('photos');
  const [selectedAlbum, setSelectedAlbum] = useState<ArchiveAlbum | null>(null);
  const [page, setPage] = useState(1);
  const [photos, setPhotos] = useState<ArchivePhoto[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: photosIndex } = useArchiveData<{ total: number; totalPages: number }>('media/photos-index.json');
  const { data: albums, loading: albumsLoading } = useArchiveData<ArchiveAlbum[]>(
    tab === 'albums' ? 'media/albums.json' : null
  );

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
    <div className="max-w-5xl mx-auto pb-16">
      <div className="fb-card p-5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Photos</h1>
            <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
              {formatCount(photosIndex?.total || 0)} photos across your archive
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                setTab('photos');
                setSelectedAlbum(null);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
                tab === 'photos'
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Your Photos</span>
            </button>
            <button
              onClick={() => setTab('albums')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
                tab === 'albums'
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Albums</span>
            </button>
          </div>
        </div>
      </div>

      {/* YOUR PHOTOS GRID */}
      {tab === 'photos' && (
        <>
          <div className="fb-card p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
              {photos.map((ph, idx) => (
                <div
                  key={`${ph.uri}-${idx}`}
                  onClick={() =>
                    setLightbox({
                      items: photos.map(p => ({
                        uri: p.uri,
                        type: 'photo',
                        caption: p.description || p.album,
                        timestamp: p.timestamp,
                      })),
                      index: idx,
                    })
                  }
                  className="relative aspect-square rounded-lg overflow-hidden bg-black/10 dark:bg-black/40 cursor-pointer group"
                >
                  <img
                    src={ph.uri}
                    alt={ph.description || 'Photo'}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onError={e => {
                      (e.target as HTMLImageElement).src =
                        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"%3E%3Crect fill="%23333" width="200" height="200"/%3E%3C/svg%3E';
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="text-[11px] text-white truncate">{formatShortDate(ph.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {hasMore && (
            <div className="text-center mt-5">
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={loadingMore}
                className="fb-btn-primary px-6 py-2.5"
              >
                {loadingMore ? 'Loading...' : `Load More Photos (${photos.length} / ${formatCount(photosIndex?.total || 0)})`}
              </button>
            </div>
          )}
        </>
      )}

      {/* ALBUMS VIEW */}
      {tab === 'albums' && !selectedAlbum && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {albumsLoading ? (
            <div className="col-span-full fb-card p-10 text-center text-fb-text-light">
              Loading albums...
            </div>
          ) : (
            (albums || []).map(album => (
              <button
                key={album.id}
                onClick={() => setSelectedAlbum(album)}
                className="fb-card overflow-hidden text-left group hover:shadow-md transition-shadow"
              >
                <div className="aspect-square bg-fb-gray dark:bg-fb-dm-hover overflow-hidden">
                  {album.coverPhoto ? (
                    <img
                      src={album.coverPhoto}
                      alt={album.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-fb-text-light">
                      <FolderOpen className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-sm text-fb-text dark:text-fb-dm-text truncate">
                    {album.name}
                  </h3>
                  <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-0.5">
                    {album.photoCount} {album.photoCount === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* SELECTED ALBUM DETAIL */}
      {tab === 'albums' && selectedAlbum && (
        <div className="space-y-4">
          <div className="fb-card p-4 flex items-center gap-3">
            <button onClick={() => setSelectedAlbum(null)} className="fb-icon-btn">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-fb-text dark:text-fb-dm-text">
                {selectedAlbum.name}
              </h2>
              <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
                {selectedAlbum.photoCount} photos
                {selectedAlbum.description ? ` · ${selectedAlbum.description}` : ''}
              </p>
            </div>
          </div>

          <div className="fb-card p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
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
                  className="aspect-square rounded-lg overflow-hidden bg-black/10 cursor-pointer group"
                >
                  <img
                    src={ph.uri}
                    alt={ph.description || selectedAlbum.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
              ))}
            </div>
          </div>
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
