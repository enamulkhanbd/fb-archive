import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Users,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Film,
  Sparkles,
  Flag,
  Calendar,
  Clock,
  Copy,
  Check,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  Globe,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Switch } from '@astryxdesign/core/Switch';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useUserPosts, deleteUserPost } from '../hooks/useUserPosts';
import { useToast } from '../components/ui/Toast';
import { PostComposerModal } from '../components/PostComposer';
import { formatCount, formatShortDate } from '../utils/format';
import type { ArchivePost, PublicSections } from '../types/archive';

const SECTION_LIST: Array<{
  key: keyof PublicSections;
  label: string;
  icon: typeof FileText;
}> = [
  { key: 'posts', label: 'Posts', icon: FileText },
  { key: 'photos', label: 'Photos', icon: ImageIcon },
  { key: 'videos', label: 'Videos', icon: Film },
  { key: 'stories', label: 'Stories', icon: Sparkles },
  { key: 'groups', label: 'Groups', icon: Users },
  { key: 'pages', label: 'Pages', icon: Flag },
  { key: 'events', label: 'Events', icon: Calendar },
  { key: 'memories', label: 'Memories', icon: Clock },
];

const styles = stylex.create({
  page: {
    maxWidth: '680px',
    marginInline: 'auto',
    paddingInline: {
      default: '12px',
      '@media (min-width: 768px)': '0px',
    },
    paddingTop: {
      default: '12px',
      '@media (min-width: 768px)': '4px',
    },
    paddingBottom: '32px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingInline: '4px',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  card: {
    borderRadius: radiusVars['--radius-element'],
    boxShadow: shadowVars['--shadow-low'],
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  },
  statCell: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    paddingBlock: '14px',
    paddingInline: '8px',
  },
  statBorder: {
    borderLeftWidth: '1px',
    borderLeftStyle: 'solid',
    borderLeftColor: colorVars['--color-border'],
  },
  groupTitle: {
    paddingTop: '14px',
    paddingBottom: '6px',
    paddingInline: '16px',
  },
  listRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBlock: '12px',
    paddingInline: '16px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
  },
  listRowFirst: {
    borderTopWidth: 0,
  },
  rowLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
    flex: 1,
    color: colorVars['--color-text-primary'],
  },
  linkText: {
    fontSize: '14px',
    color: colorVars['--color-text-secondary'],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  postThumb: {
    width: '40px',
    height: '40px',
    borderRadius: radiusVars['--radius-inner'],
    objectFit: 'cover',
    flexShrink: 0,
    backgroundColor: colorVars['--color-background-muted'],
  },
  postMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    minWidth: 0,
    flex: 1,
  },
  rowActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0,
  },
  emptyLine: {
    paddingBlock: '18px',
    paddingInline: '16px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
  },
  privateNote: {
    paddingInline: '4px',
  },
});

export default function AdminDashboardPage() {
  const {
    manifest,
    followerCount,
    publicSections,
    hiddenPostIds,
    updateSectionVisibility,
    togglePostHidden,
    logout,
    authEnabled,
  } = useAuth();
  const { posts: userPosts } = useUserPosts();
  const { showToast } = useToast();

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<ArchivePost | undefined>(undefined);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const publicUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  const totalPosts = useMemo(
    () => (manifest?.counts.posts || 0) + userPosts.length,
    [manifest?.counts.posts, userPosts.length]
  );

  const handleToggleSection = async (key: keyof PublicSections, label: string) => {
    setSavingKey(key);
    const next = !publicSections[key];
    const ok = await updateSectionVisibility({ [key]: next });
    setSavingKey(null);
    showToast(ok ? `${label} is now ${next ? 'public' : 'hidden'}.` : 'Could not update.');
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast('Link copied.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy link.');
    }
  };

  const handleTogglePost = async (postId: string, mediaUris: string[]) => {
    setBusyPostId(postId);
    const res = await togglePostHidden(postId, mediaUris);
    setBusyPostId(null);
    if (res !== null) {
      showToast(res ? 'Post hidden.' : 'Post visible.');
    }
  };

  const handleDeleteUserPost = async (postId: string) => {
    setBusyPostId(postId);
    try {
      await deleteUserPost(postId);
      setConfirmDeleteId(null);
      showToast('Post deleted.');
    } catch {
      showToast('Could not delete post.');
    } finally {
      setBusyPostId(null);
    }
  };

  return (
    <div {...stylex.props(styles.page)}>
      {/* Minimal Header — single New Post action */}
      <div {...stylex.props(styles.header)}>
        <Heading level={1} weight="bold">
          Admin
        </Heading>
        <div {...stylex.props(styles.headerActions)}>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={16} />}
            label="New post"
            onClick={() => {
              setEditingPost(undefined);
              setComposerOpen(true);
            }}
          />
          {authEnabled && (
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<LogOut size={18} />}
              label="Log out"
              onClick={() => logout()}
            />
          )}
        </div>
      </div>

      {/* Compact 3-stat strip */}
      <Card padding={0} elevation="low" xstyle={styles.card}>
        <div {...stylex.props(styles.statsRow)}>
          <div {...stylex.props(styles.statCell)}>
            <Text size="lg" weight="bold" color="primary">
              {formatCount(followerCount)}
            </Text>
            <Text size="xsm" color="secondary">
              Followers
            </Text>
          </div>
          <div {...stylex.props(styles.statCell, styles.statBorder)}>
            <Text size="lg" weight="bold" color="primary">
              {formatCount(totalPosts)}
            </Text>
            <Text size="xsm" color="secondary">
              Posts
            </Text>
          </div>
          <div {...stylex.props(styles.statCell, styles.statBorder)}>
            <Text size="lg" weight="bold" color="primary">
              {formatCount(hiddenPostIds.length)}
            </Text>
            <Text size="xsm" color="secondary">
              Hidden
            </Text>
          </div>
        </div>
      </Card>

      {/* Public link — single row */}
      <Card padding={0} elevation="low" xstyle={styles.card}>
        <div {...stylex.props(styles.listRow, styles.listRowFirst)}>
          <div {...stylex.props(styles.rowLeft)}>
            <Globe size={18} style={{ flexShrink: 0 }} />
            <span {...stylex.props(styles.linkText)}>{publicUrl}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={copied ? <Check size={15} /> : <Copy size={15} />}
            label={copied ? 'Copied' : 'Copy'}
            onClick={handleCopyUrl}
          />
        </div>
      </Card>

      {/* Public visibility — flat Facebook Settings rows */}
      <Card padding={0} elevation="low" xstyle={styles.card}>
        <div {...stylex.props(styles.groupTitle)}>
          <Text size="sm" weight="semibold" color="secondary">
            Public sections
          </Text>
        </div>
        {SECTION_LIST.map(sec => {
          const Icon = sec.icon;
          const isOn = publicSections[sec.key];
          return (
            <div key={sec.key} {...stylex.props(styles.listRow)}>
              <div {...stylex.props(styles.rowLeft)}>
                <Icon size={20} strokeWidth={1.85} style={{ flexShrink: 0 }} />
                <Text size="base" weight="medium" color="primary">
                  {sec.label}
                </Text>
              </div>
              <Switch
                label={sec.label}
                isLabelHidden
                value={isOn}
                isDisabled={savingKey === sec.key}
                onChange={() => handleToggleSection(sec.key, sec.label)}
              />
            </div>
          );
        })}
      </Card>

      {/* New posts list — no duplicate Add button */}
      <Card padding={0} elevation="low" xstyle={styles.card}>
        <div {...stylex.props(styles.groupTitle)}>
          <Text size="sm" weight="semibold" color="secondary">
            New posts
          </Text>
        </div>

        {userPosts.length === 0 ? (
          <div {...stylex.props(styles.emptyLine)}>
            <Text size="sm" color="secondary">
              No new posts yet.
            </Text>
          </div>
        ) : (
          userPosts.map(post => {
            const isHidden = hiddenPostIds.includes(post.id);
            const busy = busyPostId === post.id;
            const firstPhoto = (post.media || []).find(m => m.type === 'photo');
            const isConfirming = confirmDeleteId === post.id;

            return (
              <div key={post.id} {...stylex.props(styles.listRow)}>
                <div {...stylex.props(styles.rowLeft)}>
                  {firstPhoto && (
                    <img src={firstPhoto.uri} alt="" {...stylex.props(styles.postThumb)} />
                  )}
                  <div {...stylex.props(styles.postMeta)}>
                    <Text size="sm" weight="medium" color="primary" maxLines={1}>
                      {post.text || `${post.media?.length || 0} media`}
                    </Text>
                    <Text size="xsm" color="secondary">
                      {formatShortDate(post.timestamp)}
                      {isHidden ? ' · Hidden' : ''}
                    </Text>
                  </div>
                </div>

                <div {...stylex.props(styles.rowActions)}>
                  {isConfirming ? (
                    <>
                      <Button
                        size="sm"
                        variant="destructive"
                        isDisabled={busy}
                        label="Delete"
                        onClick={() => handleDeleteUserPost(post.id)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        isDisabled={busy}
                        label="Cancel"
                        onClick={() => setConfirmDeleteId(null)}
                      />
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        isDisabled={busy}
                        icon={<Pencil size={16} />}
                        label="Edit"
                        onClick={() => {
                          setEditingPost(post);
                          setComposerOpen(true);
                        }}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        isDisabled={busy}
                        icon={isHidden ? <Eye size={16} /> : <EyeOff size={16} />}
                        label={isHidden ? 'Show publicly' : 'Hide from public'}
                        onClick={() =>
                          handleTogglePost(
                            post.id,
                            (post.media || []).map(m => m.uri)
                          )
                        }
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        isDisabled={busy}
                        icon={<Trash2 size={16} />}
                        label="Delete"
                        onClick={() => setConfirmDeleteId(post.id)}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Card>

      <div {...stylex.props(styles.privateNote)}>
        <Text size="xsm" color="secondary">
          Friends, Messenger, Saved, Activity Log and Notifications are always private.
        </Text>
      </div>

      <PostComposerModal
        isOpen={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingPost(undefined);
        }}
        editingPost={editingPost}
      />
    </div>
  );
}
