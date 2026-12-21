import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  MapPin,
  Calendar,
  ExternalLink,
  Sparkles,
  Globe,
  Users,
  Heart,
  MessageCircle,
  StickyNote,
  Pencil,
  Trash2,
  MoreHorizontal,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import type { ArchivePost, GroupPost, OwnPostComment } from '../types/archive';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import { deleteUserPost } from '../hooks/useUserPosts';
import { formatFullDate, formatRelativeTime } from '../utils/format';
import {
  findOwnCommentsForPost,
  getPostNote,
  isPostFavorited,
  POST_INTERACTIONS_EVENT,
  savePostNote,
  togglePostFavorite,
} from '../utils/postInteractions';
import Avatar from './Avatar';
import { PostComposerModal } from './PostComposer';
import BottomSheet from './ui/BottomSheet';
import { useToast } from './ui/Toast';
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
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': 'var(--shadow-low)',
    },
    borderBottomWidth: {
      default: '6px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-background-body'],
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
    paddingBlock: '8px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: colorVars['--color-text-secondary'],
  },
  actionBar: {
    marginInline: '12px',
    paddingBlock: '4px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '4px',
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    height: '36px',
    borderRadius: radiusVars['--radius-inner'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    transitionProperty: 'background-color, color',
    transitionDuration: '120ms',
  },
  actionBtnActive: {
    color: colorVars['--color-accent'],
  },
  actionBtnFav: {
    color: colorVars['--color-text-red'],
  },
  drawerWrap: {
    paddingInline: '16px',
    paddingTop: '10px',
    paddingBottom: '12px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  commentRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  },
  commentBubble: {
    backgroundColor: colorVars['--color-background-muted'],
    borderRadius: '16px',
    paddingBlock: '8px',
    paddingInline: '12px',
    maxWidth: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  commentText: {
    fontSize: '13px',
    lineHeight: 1.4,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: 0,
  },
  noteRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  noteInputFlex: {
    flex: 1,
    minWidth: 0,
  },
  savedNoteBox: {
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-accent-muted'],
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '8px',
  },
  ownerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0,
  },
  ownerIconBtn: {
    width: '32px',
    height: '32px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-background-muted'],
    },
    color: {
      default: colorVars['--color-text-secondary'],
      ':hover': colorVars['--color-text-primary'],
    },
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  confirmDeleteRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
  },
  sheetActionRow: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBlock: '12px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-background-muted'],
    },
    color: colorVars['--color-text-primary'],
    fontSize: '15px',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
    textAlign: 'left',
  },
  sheetActionDanger: {
    color: colorVars['--color-text-red'],
  },
});

export default function PostCard({ post, onOpenLightbox }: PostCardProps) {
  const { manifest, isAdmin, hiddenPostIds, togglePostHidden } = useAuth();
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [favorited, setFavorited] = useState(() => isPostFavorited(post.id));
  const [savedNote, setSavedNote] = useState(() => getPostNote(post.id));
  const [noteDraft, setNoteDraft] = useState(() => getPostNote(post.id));

  const groupPost = isGroupPost(post);
  const isUserPost = !groupPost && post.source === 'user';
  const isHidden = isAdmin && hiddenPostIds.includes(post.id);

  const { data: ownComments } = useArchiveData<OwnPostComment[]>(
    isAdmin && !groupPost && !isUserPost ? 'activity/own-comments.json' : null
  );

  useEffect(() => {
    const sync = () => {
      setFavorited(isPostFavorited(post.id));
      const latestNote = getPostNote(post.id);
      setSavedNote(latestNote);
    };
    window.addEventListener(POST_INTERACTIONS_EVENT, sync);
    return () => window.removeEventListener(POST_INTERACTIONS_EVENT, sync);
  }, [post.id]);

  const matchedComments = useMemo(
    () => (groupPost ? [] : findOwnCommentsForPost(ownComments, post.timestamp, 48)),
    [groupPost, ownComments, post.timestamp]
  );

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

  const handleToggleFavorite = () => {
    const next = togglePostFavorite(post.id);
    setFavorited(next);
    showToast(next ? 'Saved to favorites.' : 'Removed from favorites.');
  };

  const handleSaveNote = () => {
    savePostNote(post.id, noteDraft);
    const trimmed = noteDraft.trim();
    setSavedNote(trimmed);
    setNoteOpen(false);
    showToast(trimmed ? 'Note saved.' : 'Note removed.');
  };

  return (
    <>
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
              {isUserPost && post.updatedAt && (
                <>
                  <span>·</span>
                  <span title={`Edited ${formatFullDate(post.updatedAt)}`}>Edited</span>
                </>
              )}
              <span>·</span>
              {isHidden ? (
                <span title="Hidden from public visitors" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--color-text-red)' }}>
                  <EyeOff size={12} />
                  <span>Hidden</span>
                </span>
              ) : (
                <Globe size={12} />
              )}
            </div>
          </div>
          {isAdmin && (
            <div {...stylex.props(styles.ownerActions)}>
              <button
                type="button"
                aria-label="More options"
                title="More options"
                onClick={() => {
                  setConfirmDelete(false);
                  setMenuOpen(true);
                }}
                {...stylex.props(styles.ownerIconBtn)}
              >
                <MoreHorizontal size={20} />
              </button>
            </div>
          )}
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
          <span>
            {[
              media.length > 0
                ? `${media.length} ${media.length === 1 ? 'attachment' : 'attachments'}`
                : null,
              matchedComments.length > 0
                ? `${matchedComments.length} ${matchedComments.length === 1 ? 'comment' : 'comments'}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>

        {/* Facebook-style Archive Action Bar (Admin only — public view is read-only) */}
        {isAdmin && (
          <div {...stylex.props(styles.actionBar)}>
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-pressed={favorited}
              {...stylex.props(styles.actionBtn, favorited && styles.actionBtnFav)}
            >
              <Heart size={16} fill={favorited ? 'currentColor' : 'none'} />
              <span>{favorited ? 'Favorited' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen(o => !o)}
              aria-expanded={commentsOpen}
              {...stylex.props(
                styles.actionBtn,
                (commentsOpen || matchedComments.length > 0) && styles.actionBtnActive
              )}
            >
              <MessageCircle size={16} />
              <span>
                {matchedComments.length > 0 ? `Comments (${matchedComments.length})` : 'Comments'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNoteDraft(savedNote);
                setNoteOpen(o => !o);
              }}
              aria-expanded={noteOpen}
              {...stylex.props(
                styles.actionBtn,
                (noteOpen || Boolean(savedNote)) && styles.actionBtnActive
              )}
            >
              <StickyNote size={16} />
              <span>{savedNote ? 'Note' : 'Add Note'}</span>
            </button>
          </div>
        )}

        {/* Saved Private Note Preview (Admin only) */}
        {isAdmin && savedNote && !noteOpen && (
          <div {...stylex.props(styles.drawerWrap)}>
            <div {...stylex.props(styles.savedNoteBox)}>
              <div>
                <Text size="2xs" weight="bold" color="accent" display="block">
                  Personal Note
                </Text>
                <Text size="xsm" color="primary">
                  {savedNote}
                </Text>
              </div>
              <Button
                size="sm"
                variant="ghost"
                label="Edit"
                onClick={() => {
                  setNoteDraft(savedNote);
                  setNoteOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* Private Note Editor (Admin only) */}
        {isAdmin && noteOpen && (
          <div {...stylex.props(styles.drawerWrap)}>
            <div {...stylex.props(styles.noteRow)}>
              <div {...stylex.props(styles.noteInputFlex)}>
                <TextInput
                  label="Personal note"
                  isLabelHidden
                  placeholder="Write a private memory or note for this post..."
                  value={noteDraft}
                  onChange={setNoteDraft}
                  onEnter={handleSaveNote}
                  size="sm"
                  width="100%"
                />
              </div>
              <Button size="sm" variant="primary" label="Save" onClick={handleSaveNote} />
              {savedNote && (
                <Button
                  size="sm"
                  variant="ghost"
                  label="Clear"
                  onClick={() => {
                    setNoteDraft('');
                    savePostNote(post.id, '');
                    setSavedNote('');
                    setNoteOpen(false);
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* Matched Own-Post Comments Drawer (Admin only) */}
        {isAdmin && commentsOpen && (
          <div {...stylex.props(styles.drawerWrap)}>
            {matchedComments.length === 0 ? (
              <Text size="xsm" color="secondary">
                No follow-up comments from you were found within 48 hours of this post. (Facebook
                data exports don&apos;t include other people&apos;s comments.)
              </Text>
            ) : (
              <>
                <Text size="2xs" weight="semibold" color="secondary">
                  Your comments posted around this time
                </Text>
                {matchedComments.map(c => (
                  <div key={c.id} {...stylex.props(styles.commentRow)}>
                    <Avatar src={authorAvatar} name={authorName} size="xs" />
                    <div {...stylex.props(styles.commentBubble)}>
                      <Text size="xsm" weight="bold" color="primary">
                        {authorName}
                      </Text>
                      <p {...stylex.props(styles.commentText)}>{c.text}</p>
                      <Text size="2xs" color="secondary">
                        {formatFullDate(c.timestamp)}
                      </Text>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </article>
    </Card>
    {isAdmin && (
      <BottomSheet
        isOpen={menuOpen}
        onClose={() => {
          if (!deleting && !togglingVisibility) {
            setMenuOpen(false);
            setConfirmDelete(false);
          }
        }}
        title="Post options"
      >
        <button
          type="button"
          disabled={togglingVisibility}
          onClick={async () => {
            setTogglingVisibility(true);
            const res = await togglePostHidden(
              post.id,
              (post.media || []).map(m => m.uri)
            );
            setTogglingVisibility(false);
            setMenuOpen(false);
            if (res === null) {
              showToast('Could not update post visibility.');
            } else {
              showToast(res ? 'Hidden from public view.' : 'Visible to public.');
            }
          }}
          {...stylex.props(styles.sheetActionRow)}
        >
          {isHidden ? <Eye size={18} /> : <EyeOff size={18} />}
          <span>{isHidden ? 'Show publicly' : 'Hide from public'}</span>
        </button>
      <button
        type="button"
        onClick={() => {
          handleToggleFavorite();
          setMenuOpen(false);
        }}
        {...stylex.props(styles.sheetActionRow)}
      >
        <Heart size={18} fill={favorited ? 'currentColor' : 'none'} />
        <span>{favorited ? 'Remove from favorites' : 'Save to favorites'}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setNoteDraft(savedNote);
          setNoteOpen(true);
          setMenuOpen(false);
        }}
        {...stylex.props(styles.sheetActionRow)}
      >
        <StickyNote size={18} />
        <span>{savedNote ? 'Edit personal note' : 'Add personal note'}</span>
      </button>
      {isUserPost && (
        <>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
            {...stylex.props(styles.sheetActionRow)}
          >
            <Pencil size={18} />
            <span>Edit post</span>
          </button>
          {confirmDelete ? (
            <div {...stylex.props(styles.confirmDeleteRow)} style={{ paddingTop: '6px' }}>
              <Button
                label={deleting ? 'Deleting...' : 'Confirm delete'}
                size="sm"
                variant="destructive"
                isDisabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteUserPost(post.id);
                    setMenuOpen(false);
                    showToast('Post deleted.');
                  } catch {
                    showToast('Could not delete post.');
                  } finally {
                    setDeleting(false);
                    setConfirmDelete(false);
                  }
                }}
              />
              <Button
                label="Cancel"
                size="sm"
                variant="secondary"
                isDisabled={deleting}
                onClick={() => setConfirmDelete(false)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              {...stylex.props(styles.sheetActionRow, styles.sheetActionDanger)}
            >
              <Trash2 size={18} />
              <span>Delete post</span>
            </button>
          )}
        </>
      )}
      </BottomSheet>
    )}
    {isAdmin && isUserPost && (
      <PostComposerModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        editingPost={post as ArchivePost}
      />
    )}
    </>
  );
}
