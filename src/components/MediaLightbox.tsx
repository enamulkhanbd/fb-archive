import { useEffect, useRef, type TouchEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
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

const styles = stylex.create({
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 100,
    backgroundColor: 'rgba(0, 0, 0, 0.96)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBlock: '12px',
    paddingInline: '16px',
    backgroundImage: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.75), transparent)',
    zIndex: 10,
  },
  metaText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: '14px',
    fontWeight: 500,
  },
  circleBtn: {
    width: '40px',
    height: '40px',
    borderRadius: '9999px',
    borderWidth: 0,
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.14)',
      ':hover': 'rgba(255, 255, 255, 0.24)',
    },
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  navBtn: {
    position: 'absolute',
    zIndex: 10,
    width: '46px',
    height: '46px',
    borderRadius: '9999px',
    borderWidth: 0,
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.16)',
      ':hover': 'rgba(255, 255, 255, 0.28)',
    },
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  prevBtn: {
    left: {
      default: '12px',
      '@media (min-width: 768px)': '24px',
    },
  },
  nextBtn: {
    right: {
      default: '12px',
      '@media (min-width: 768px)': '24px',
    },
  },
  stage: {
    maxWidth: '1080px',
    maxHeight: '86vh',
    width: '100%',
    paddingInline: {
      default: '12px',
      '@media (min-width: 640px)': '64px',
    },
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaEl: {
    maxWidth: '100%',
    maxHeight: '78vh',
    objectFit: 'contain',
    borderRadius: '8px',
    backgroundColor: '#000000',
  },
  caption: {
    marginTop: '12px',
    fontSize: '14px',
    lineHeight: 1.45,
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
    maxWidth: '672px',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
});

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

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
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
    <div {...stylex.props(styles.backdrop)} onClick={onClose} role="dialog" aria-modal="true">
      <div {...stylex.props(styles.topBar)}>
        <div {...stylex.props(styles.metaText)}>
          {items.length > 1 && `${index + 1} / ${items.length}`}
          {current.timestamp ? ` · ${formatFullDate(current.timestamp)}` : ''}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          {...stylex.props(styles.circleBtn)}
        >
          <X size={20} />
        </button>
      </div>

      {hasPrev && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onChangeIndex(index - 1);
          }}
          aria-label="Previous"
          {...stylex.props(styles.navBtn, styles.prevBtn)}
        >
          <ChevronLeft size={24} />
        </button>
      )}

      {hasNext && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onChangeIndex(index + 1);
          }}
          aria-label="Next"
          {...stylex.props(styles.navBtn, styles.nextBtn)}
        >
          <ChevronRight size={24} />
        </button>
      )}

      <div
        {...stylex.props(styles.stage)}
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
            {...stylex.props(styles.mediaEl)}
          />
        ) : (
          <img
            key={current.uri}
            src={current.uri}
            alt={current.caption || 'Photo'}
            {...stylex.props(styles.mediaEl)}
            onError={e => {
              (e.target as HTMLImageElement).src =
                'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23222" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" font-size="16" fill="%23999" text-anchor="middle" dominant-baseline="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';
            }}
          />
        )}
        {current.caption && <p {...stylex.props(styles.caption)}>{current.caption}</p>}
      </div>
    </div>
  );
}
