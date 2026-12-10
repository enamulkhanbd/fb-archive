import { useState } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { MapPin, Calendar, ExternalLink, Sparkles, Globe, Users } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import type { ArchivePost, GroupPost } from '../types/archive';
import { useAuth } from '../context/AuthContext';
import { formatFullDate, formatRelativeTime } from '../utils/format';
import Avatar from './Avatar';
import type { LightboxItem } from './MediaLightbox';

interface PostCardProps {
  post: ArchivePost | GroupPost;
  onOpenLightbox?: (items: LightboxItem[], index: number) => void;
}

function isGroupPost(post: ArchivePost | GroupPost): post is GroupPost {
  return 'groupName' in post;
}

const styles = stylex.create({
  card: {
    marginBottom: '16px',
    overflow: 'hidden',
  },
  header: {
    paddingTop: '14px',
    paddingInline: '16px',
    paddingBottom: '10px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
  },
  headerBody: {
    flex: 1,
    minWidth: 0,
  },
  authorLine: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '5px',
    fontSize: '15px',
    lineHeight: 1.3,
  },
  authorLink: {
    fontWeight: 600,
    color: colorVars['--color-text-primary'],
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  groupLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontWeight: 600,
    color: colorVars['--color-text-primary'],
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  groupNameTrunc: {
    maxWidth: '260px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  metaLine: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '12px',
    color: colorVars['--color-text-secondary'],
    marginTop: '2px',
  },
  memoryBadge: {
    marginInline: '16px',
    marginBottom: '10px',
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-text-accent'],
    fontSize: '12px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  bodyWrap: {
    paddingInline: '16px',
    paddingBottom: '12px',
  },
  bodyText: {
    fontSize: '15px',
    lineHeight: 1.38,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: 0,
  },
  bodyTextShort: {
    fontSize: '24px',
    lineHeight: 1.25,
    fontWeight: 400,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: 0,
  },
  seeMoreBtn: {
    marginTop: '4px',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontSize: '14px',
    fontWeight: 600,
    color: colorVars['--color-text-secondary'],
    cursor: 'pointer',
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  chipsWrap: {
    paddingInline: '16px',
    paddingBottom: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  placeChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 600,
    color: colorVars['--color-text-accent'],
    backgroundColor: colorVars['--color-accent-muted'],
    paddingBlock: '6px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    width: 'fit-content',
  },
  eventChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 600,
    color: colorVars['--color-text-red'],
    backgroundColor: colorVars['--color-background-red'],
    paddingBlock: '6px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    width: 'fit-content',
  },
  linksWrap: {
    paddingInline: '16px',
    paddingBottom: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  linkCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    paddingBlock: '10px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
    },
    textDecoration: 'none',
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  linkMeta: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  mediaGrid1: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  mediaGrid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '2px',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  videoWrap: {
    position: 'relative',
    backgroundColor: '#000000',
  },
  videoEl: {
    width: '100%',
    maxHeight: '540px',
    objectFit: 'contain',
    display: 'block',
  },
  spanTwo: {
    gridColumn: 'span 2',
  },
  photoTile: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
    cursor: 'pointer',
  },
  photoTileSingle: {
    maxHeight: '580px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoTileSquare: {
    aspectRatio: '1 / 1',
  },
  photoTileWide: {
    aspectRatio: '16 / 9',
  },
  photoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  photoImgSingle: {
    maxHeight: '580px',
  },
  overflowScrim: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#FFFFFF',
    fontSize: '30px',
    fontWeight: 700,
  },
  fallbackTitle: {
    paddingInline: '16px',
    paddingBottom: '12px',
    fontStyle: 'italic',
  },
  footer: {
    paddingInline: '16px',
    paddingBlock: '9px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: colorVars['--color-text-secondary'],
  },
});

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
    <Card padding={0} elevation="low" xstyle={styles.card}>
      <article>
        {/* Header */}
        <div {...stylex.props(styles.header)}>
          <Link to="/profile" style={{ textDecoration: 'none' }}>
            <Avatar src={authorAvatar} name={authorName} size="md" />
          </Link>
          <div {...stylex.props(styles.headerBody)}>
            <div {...stylex.props(styles.authorLine)}>
              <Link to="/profile" {...stylex.props(styles.authorLink)}>
                {authorName}
              </Link>
              {groupPost && (
                <>
                  <Text color="secondary">▸</Text>
                  <Link to={`/groups/${post.groupSlug}`} {...stylex.props(styles.groupLink)}>
                    <Users size={14} color="var(--color-accent)" style={{ flexShrink: 0 }} />
                    <span {...stylex.props(styles.groupNameTrunc)}>{post.groupName}</span>
                  </Link>
                </>
              )}
            </div>
            <div {...stylex.props(styles.metaLine)}>
              <span title={formatFullDate(post.timestamp)}>{formatFullDate(post.timestamp)}</span>
              {post.timestamp > 0 && (
                <>
                  <span>·</span>
                  <span>{formatRelativeTime(post.timestamp)}</span>
                </>
              )}
              <span>·</span>
              <Globe size={12} />
            </div>
          </div>
        </div>

        {/* Memory Banner */}
        {!groupPost && post.isMemory && (
          <div {...stylex.props(styles.memoryBadge)}>
            <Sparkles size={15} />
            <span>Shared a Memory</span>
          </div>
        )}

        {/* Body Text */}
        {text && (
          <div {...stylex.props(styles.bodyWrap)}>
            <p
              {...stylex.props(
                media.length === 0 && text.length <= 85 && (!post.links || post.links.length === 0)
                  ? styles.bodyTextShort
                  : styles.bodyText
              )}
            >
              {displayText}
            </p>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded(e => !e)}
                {...stylex.props(styles.seeMoreBtn)}
              >
                {expanded ? 'See less' : 'See more'}
              </button>
            )}
          </div>
        )}

        {/* Places & Events */}
        {!groupPost && (post.places.length > 0 || post.events.length > 0) && (
          <div {...stylex.props(styles.chipsWrap)}>
            {post.places.map((pl, idx) => (
              <div key={`pl-${idx}`} {...stylex.props(styles.placeChip)}>
                <MapPin size={14} style={{ flexShrink: 0 }} />
                <span>
                  {pl.name}
                  {pl.address ? ` · ${pl.address}` : ''}
                </span>
              </div>
            ))}
            {post.events.map((ev, idx) => (
              <div key={`ev-${idx}`} {...stylex.props(styles.eventChip)}>
                <Calendar size={14} style={{ flexShrink: 0 }} />
                <span>{ev.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* External Links */}
        {post.links && post.links.length > 0 && (
          <div {...stylex.props(styles.linksWrap)}>
            {post.links.map((lk, idx) => (
              <a
                key={`lk-${idx}`}
                href={lk.url}
                target="_blank"
                rel="noopener noreferrer"
                {...stylex.props(styles.linkCard)}
              >
                <div {...stylex.props(styles.linkMeta)}>
                  <Text size="xsm" weight="semibold" color="primary" maxLines={1}>
                    {lk.name || lk.url}
                  </Text>
                  <Text size="2xs" color="secondary" maxLines={1}>
                    {lk.url}
                  </Text>
                </div>
                <ExternalLink size={16} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        )}

        {/* Media Collage */}
        {media.length > 0 && (
          <div
            {...stylex.props(
              visibleMedia.length === 1 ? styles.mediaGrid1 : styles.mediaGrid2
            )}
          >
            {visibleMedia.map((item, idx) => {
              const isSpanTwo = visibleMedia.length === 3 && idx === 0;
              const showOverflow = idx === 3 && extraCount > 0;

              if (item.type === 'video') {
                return (
                  <div
                    key={idx}
                    {...stylex.props(styles.videoWrap, isSpanTwo && styles.spanTwo)}
                  >
                    <video
                      src={item.uri}
                      controls
                      preload="metadata"
                      {...stylex.props(styles.videoEl)}
                    />
                  </div>
                );
              }

              return (
                <div
                  key={idx}
                  onClick={() => openMediaAt(idx)}
                  {...stylex.props(
                    styles.photoTile,
                    isSpanTwo && styles.spanTwo,
                    isSpanTwo
                      ? styles.photoTileWide
                      : visibleMedia.length === 1
                      ? styles.photoTileSingle
                      : styles.photoTileSquare
                  )}
                >
                  <img
                    src={item.uri}
                    alt={item.description || `Post media ${idx + 1}`}
                    loading="lazy"
                    {...stylex.props(
                      styles.photoImg,
                      visibleMedia.length === 1 && styles.photoImgSingle
                    )}
                    onError={e => {
                      (e.target as HTMLImageElement).src =
                        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23e4e6eb" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" font-size="14" fill="%2365676b" text-anchor="middle" dominant-baseline="middle"%3EMedia unavailable%3C/text%3E%3C/svg%3E';
                    }}
                  />
                  {showOverflow && (
                    <div {...stylex.props(styles.overflowScrim)}>+{extraCount}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Fallback Title */}
        {!text && media.length === 0 && post.title && (
          <div {...stylex.props(styles.fallbackTitle)}>
            <Text size="sm" color="secondary">
              {post.title}
            </Text>
          </div>
        )}

        {/* Subtle Archive Footer */}
        <div {...stylex.props(styles.footer)}>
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
    </Card>
  );
}
