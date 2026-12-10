import { useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatFullDate } from '../utils/format';

export interface LightboxItem {
  uri: string;
  type?: 'photo' | 'video';
  caption?: string;
  timestamp?: number;
}

interface MediaLightboxProps {
  items: LightboxItem[];
  index: number;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

export default function MediaLightbox({
  items,
  index,
  onChangeIndex,
  onClose,
}: MediaLightboxProps) {
  const current = items[index];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    if (delta > 0 && hasPrev) onChangeIndex(index - 1);
    if (delta < 0 && hasNext) onChangeIndex(index + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onChangeIndex(index - 1);
      if (e.key === 'ArrowRight' && hasNext) onChangeIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, hasPrev, hasNext, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/70 to-transparent z-10">
        <div className="text-white/80 text-sm">
          {items.length > 1 && `${index + 1} / ${items.length}`}
          {current.timestamp ? ` · ${formatFullDate(current.timestamp)}` : ''}
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Prev / Next */}
      {hasPrev && (
        <button
          onClick={e => {
            e.stopPropagation();
            onChangeIndex(index - 1);
          }}
          aria-label="Previous"
          className="absolute left-3 md:left-6 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}
      {hasNext && (
        <button
          onClick={e => {
            e.stopPropagation();
            onChangeIndex(index + 1);
          }}
          aria-label="Next"
          className="absolute right-3 md:right-6 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}

      {/* Media Content */}
      <div
        className="max-w-5xl max-h-[85vh] w-full px-2 sm:px-14 flex flex-col items-center justify-center"
        onClick={e => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {current.type === 'video' ? (
          <video
            key={current.uri}
            src={current.uri}
            controls
            autoPlay
            className="max-w-full max-h-[78vh] rounded-lg bg-black"
          />
        ) : (
          <img
            key={current.uri}
            src={current.uri}
            alt={current.caption || 'Photo'}
            className="max-w-full max-h-[78vh] object-contain rounded-lg"
            onError={e => {
              (e.target as HTMLImageElement).src =
                'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23222" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" font-size="16" fill="%23999" text-anchor="middle" dominant-baseline="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';
            }}
          />
        )}
        {current.caption && (
          <p className="mt-3 text-sm text-white/90 text-center max-w-2xl line-clamp-3">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}
