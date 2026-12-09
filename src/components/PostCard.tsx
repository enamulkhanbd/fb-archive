import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, ExternalLink, Sparkles, Globe, Users } from 'lucide-react';
import { ArchivePost, GroupPost } from '../types/archive';
import { useAuth } from '../context/AuthContext';
import { formatFullDate, formatRelativeTime } from '../utils/format';
import Avatar from './Avatar';
import { LightboxItem } from './MediaLightbox';

interface PostCardProps {
  post: ArchivePost | GroupPost;
  onOpenLightbox?: (items: LightboxItem[], index: number) => void;
}

function isGroupPost(post: ArchivePost | GroupPost): post is GroupPost {
  return 'groupName' in post;
}

export default function PostCard({ post, onOpenLightbox }: PostCardProps) {
  const { manifest } = useAuth();
  const [expanded, setExpanded] = useState(false);

  const authorName = manifest?.profile.name || 'Enamul Khan';
  const authorAvatar = manifest?.profile.avatar || '';

  const text = post.text || '';
  const isLong = text.length > 420;
  const displayText = isLong && !expanded ? `${text.slice(0, 420)}...` : text;

  const media = post.media || [];
  const visibleMedia = media.slice(0, 4);
  const extraCount = media.length - 4;

  const openMediaAt = (idx: number) => {
    if (!onOpenLightbox) return;
    const items: LightboxItem[] = media.map(m => ({
      uri: m.uri,
      type: m.type,
      caption: m.description || text.slice(0, 160),
      timestamp: post.timestamp,
    }));
    onOpenLightbox(items, idx);
  };

  const groupPost = isGroupPost(post);

  return (
    <article className="fb-card mb-4 overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-3.5 pb-2.5 flex items-start gap-3">
        <Link to="/profile">
          <Avatar src={authorAvatar} name={authorName} size="md" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center flex-wrap gap-1 text-[15px] leading-snug">
            <Link
              to="/profile"
              className="font-semibold text-fb-text dark:text-fb-dm-text hover:underline"
            >
              {authorName}
            </Link>
            {groupPost && (
              <>
                <span className="fb-muted">▸</span>
                <Link
                  to={`/groups/${post.groupSlug}`}
                  className="font-semibold text-fb-text dark:text-fb-dm-text hover:underline inline-flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5 text-fb-blue shrink-0" />
                  <span className="truncate max-w-[260px]">{post.groupName}</span>
                </Link>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs fb-muted mt-0.5">
            <span title={formatFullDate(post.timestamp)}>{formatFullDate(post.timestamp)}</span>
            {post.timestamp > 0 && (
              <>
                <span>·</span>
                <span>{formatRelativeTime(post.timestamp)}</span>
              </>
            )}
            <span>·</span>
            <Globe className="w-3 h-3" />
          </div>
        </div>
      </div>

      {/* Memory Banner */}
      {!groupPost && post.isMemory && (
        <div className="mx-4 mb-2.5 px-3 py-2 rounded-lg bg-fb-light dark:bg-fb-blue/15 text-fb-blue text-xs font-semibold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          <span>Shared a Memory</span>
        </div>
      )}

      {/* Body Text */}
      {text && (
        <div className="px-4 pb-3">
          <p className="text-[15px] text-fb-text dark:text-fb-dm-text leading-[1.6] whitespace-pre-wrap break-words">
            {displayText}
          </p>
          {isLong && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="mt-1 text-sm font-semibold fb-muted hover:underline"
            >
              {expanded ? 'See less' : 'See more'}
            </button>
          )}
        </div>
      )}

      {/* Places & Events */}
      {!groupPost && (post.places.length > 0 || post.events.length > 0) && (
        <div className="px-4 pb-3 space-y-1.5">
          {post.places.map((pl, idx) => (
            <div
              key={`pl-${idx}`}
              className="flex items-center gap-1.5 text-xs font-medium text-fb-blue bg-fb-light/70 dark:bg-fb-blue/15 px-2.5 py-1.5 rounded-lg w-fit"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>
                {pl.name}
                {pl.address ? ` · ${pl.address}` : ''}
              </span>
            </div>
          ))}
          {post.events.map((ev, idx) => (
            <div
              key={`ev-${idx}`}
              className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-1.5 rounded-lg w-fit"
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{ev.name}</span>
            </div>
          ))}
        </div>
      )}

      {/* External Links */}
      {post.links && post.links.length > 0 && (
        <div className="px-4 pb-3 space-y-2">
          {post.links.map((lk, idx) => (
            <a
              key={`lk-${idx}`}
              href={lk.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-fb-gray dark:bg-fb-dm-hover hover:bg-fb-gray-hover dark:hover:bg-fb-dm-border transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-fb-text dark:text-fb-dm-text truncate">
                  {lk.name || lk.url}
                </p>
                <p className="text-[11px] fb-muted truncate">{lk.url}</p>
              </div>
              <ExternalLink className="w-4 h-4 fb-muted shrink-0" />
            </a>
          ))}
        </div>
      )}

      {/* Media Collage */}
      {media.length > 0 && (
        <div
          className={`bg-black/5 dark:bg-black/40 border-y border-black/5 dark:border-white/5 ${
            visibleMedia.length === 1 ? 'grid grid-cols-1' : 'grid grid-cols-2 gap-0.5'
          }`}
        >
          {visibleMedia.map((item, idx) => {
            const isSpanTwo = visibleMedia.length === 3 && idx === 0;
            const showOverflow = idx === 3 && extraCount > 0;

            if (item.type === 'video') {
              return (
                <div
                  key={idx}
                  className={`relative bg-black ${isSpanTwo ? 'col-span-2' : ''}`}
                >
                  <video
                    src={item.uri}
                    controls
                    preload="metadata"
                    className="w-full max-h-[540px] object-contain"
                  />
                </div>
              );
            }

            return (
              <div
                key={idx}
                onClick={() => openMediaAt(idx)}
                className={`relative overflow-hidden bg-black/10 dark:bg-black/50 cursor-pointer group ${
                  isSpanTwo
                    ? 'col-span-2 aspect-[16/9]'
                    : visibleMedia.length === 1
                    ? 'max-h-[580px] flex items-center justify-center'
                    : 'aspect-square'
                }`}
              >
                <img
                  src={item.uri}
                  alt={item.description || `Post media ${idx + 1}`}
                  loading="lazy"
                  className={`w-full h-full ${
                    visibleMedia.length === 1 ? 'object-cover max-h-[580px]' : 'object-cover'
                  } group-hover:brightness-95 transition`}
                  onError={e => {
                    (e.target as HTMLImageElement).src =
                      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23e4e6eb" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" font-size="14" fill="%2365676b" text-anchor="middle" dominant-baseline="middle"%3EMedia unavailable%3C/text%3E%3C/svg%3E';
                  }}
                />
                {showOverflow && (
                  <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-3xl font-bold">
                    +{extraCount}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Fallback Title when no body/media */}
      {!text && media.length === 0 && post.title && (
        <div className="px-4 pb-3 text-sm fb-muted italic">{post.title}</div>
      )}

      {/* Subtle Present-Day Archive Footer Strip */}
      <div className="px-4 py-2 border-t fb-divider flex items-center justify-between text-[11px] fb-muted">
        <span>
          {groupPost
            ? `Group Post · ${post.groupName}`
            : post.isMemory
            ? 'Memory Post'
            : post.source === 'other_timeline'
            ? 'Posted on another timeline'
            : 'Timeline Post'}
        </span>
        {media.length > 0 && (
          <span>
            {media.length} {media.length === 1 ? 'attachment' : 'attachments'}
          </span>
        )}
      </div>
    </article>
  );
}
