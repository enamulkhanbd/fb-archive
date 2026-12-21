import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  Shield,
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
  ExternalLink,
  Plus,
  Trash2,
  LogOut,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Stack, HStack } from '@astryxdesign/core/Stack';
import { Switch } from '@astryxdesign/core/Switch';
import { Badge } from '@astryxdesign/core/Badge';
import { Divider } from '@astryxdesign/core/Divider';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useUserPosts, deleteUserPost } from '../hooks/useUserPosts';
import { useToast } from '../components/ui/Toast';
import { PostComposerModal } from '../components/PostComposer';
import { formatCount, formatShortDate } from '../utils/format';
import type { PublicSections } from '../types/archive';

const SECTION_META: Array<{
  key: keyof PublicSections;
  label: string;
  description: string;
  icon: typeof FileText;
}> = [
  { key: 'posts', label: 'Posts Feed', description: 'Show timeline & new posts publicly', icon: FileText },
  { key: 'photos', label: 'Photos & Albums', description: 'Allow visitors to browse photos', icon: ImageIcon },
  { key: 'videos', label: 'Videos', description: 'Allow visitors to watch videos', icon: Film },
  { key: 'stories', label: 'Stories Archive', description: 'Show archived stories publicly', icon: Sparkles },
  { key: 'groups', label: 'Groups', description: 'Show group posts publicly', icon: Users },
  { key: 'pages', label: 'Pages', description: 'Show liked & followed pages', icon: Flag },
  { key: 'events', label: 'Events', description: 'Show past events publicly', icon: Calendar },
  { key: 'memories', label: 'Memories', description: 'Show On This Day memories publicly', icon: Clock },
];

const styles = stylex.create({
  page: {
    maxWidth: '920px',
    marginInline: 'auto',
    paddingInline: {
      default: '12px',
      '@media (min-width: 768px)': '0px',
    },
    paddingTop: {
      default: '12px',
      '@media (min-width: 768px)': '0px',
    },
  },
  headerCard: {
    borderRadius: radiusVars['--radius-element'],
    boxShadow: shadowVars['--shadow-low'],
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(2, minmax(0, 1fr))',
      '@media (min-width: 640px)': 'repeat(4, minmax(0, 1fr))',
    },
    gap: '12px',
  },
  statCard: {
    borderRadius: radiusVars['--radius-element'],
    boxShadow: shadowVars['--shadow-low'],
  },
  sectionRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBlock: '10px',
  },
  sectionMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
    flex: 1,
  },
  iconCircle: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-accent'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  postRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBlock: '10px',
  },
  postText: {
    minWidth: 0,
    flex: 1,
  },
  urlBox: {
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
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
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const publicUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  const enabledCount = useMemo(
    () => Object.values(publicSections).filter(Boolean).length,
    [publicSections]
  );

  const handleToggleSection = async (key: keyof PublicSections) => {
    setSavingKey(key);
    const next = !publicSections[key];
    const ok = await updateSectionVisibility({ [key]: next });
    setSavingKey(null);
    showToast(ok ? `${key} is now ${next ? 'public' : 'hidden'}.` : 'Could not update visibility.');
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast('Public link copied.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy link.');
    }
  };

  const handleTogglePost = async (postId: string, mediaUris: string[]) => {
    setBusyPostId(postId);
    const res = await togglePostHidden(postId, mediaUris);
    setBusyPostId(null);
    if (res === null) {
      showToast('Could not update post visibility.');
    } else {
      showToast(res ? 'Post hidden from public view.' : 'Post is now public.');
    }
  };

  const handleDeleteUserPost = async (postId: string) => {
    setBusyPostId(postId);
    try {
      await deleteUserPost(postId);
      showToast('Post deleted.');
    } catch {
      showToast('Could not delete post.');
    } finally {
      setBusyPostId(null);
    }
  };

  return (
    <Stack gap={4} xstyle={styles.page}>
      {/* Header */}
      <Card padding={4} elevation="low" xstyle={styles.headerCard}>
        <HStack justify="between" align="center" wrap="wrap" gap={3}>
          <HStack align="center" gap={3}>
            <Stack xstyle={styles.iconCircle}>
              <Shield size={20} />
            </Stack>
            <Stack gap={1}>
              <Heading level={1} weight="bold">
                Admin Dashboard
              </Heading>
              <Text size="sm" color="secondary">
                Control public visibility, posts, and followers for your site.
              </Text>
            </Stack>
          </HStack>

          <HStack gap={2} wrap="wrap">
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={16} />}
              label="New Post"
              onClick={() => setComposerOpen(true)}
            />
            <Link to="/" style={{ textDecoration: 'none' }}>
              <Button
                variant="secondary"
                size="sm"
                icon={<ExternalLink size={16} />}
                label="View Feed"
              />
            </Link>
            {authEnabled && (
              <Button
                variant="ghost"
                size="sm"
                icon={<LogOut size={16} />}
                label="Log Out"
                onClick={() => logout()}
              />
            )}
          </HStack>
        </HStack>
      </Card>

      {/* Stats Overview */}
      <Stack xstyle={styles.statsGrid}>
        <Card padding={4} elevation="low" xstyle={styles.statCard}>
          <Stack gap={1}>
            <Text size="xsm" color="secondary" weight="semibold">
              Followers
            </Text>
            <Heading level={2} weight="bold">
              {formatCount(followerCount)}
            </Heading>
          </Stack>
        </Card>
        <Card padding={4} elevation="low" xstyle={styles.statCard}>
          <Stack gap={1}>
            <Text size="xsm" color="secondary" weight="semibold">
              Total Posts
            </Text>
            <Heading level={2} weight="bold">
              {formatCount((manifest?.counts.posts || 0) + userPosts.length)}
            </Heading>
          </Stack>
        </Card>
        <Card padding={4} elevation="low" xstyle={styles.statCard}>
          <Stack gap={1}>
            <Text size="xsm" color="secondary" weight="semibold">
              Hidden Posts
            </Text>
            <Heading level={2} weight="bold">
              {formatCount(hiddenPostIds.length)}
            </Heading>
          </Stack>
        </Card>
        <Card padding={4} elevation="low" xstyle={styles.statCard}>
          <Stack gap={1}>
            <Text size="xsm" color="secondary" weight="semibold">
              Public Sections
            </Text>
            <Heading level={2} weight="bold">
              {enabledCount} / {SECTION_META.length}
            </Heading>
          </Stack>
        </Card>
      </Stack>

      {/* Public Link */}
      <Card padding={4} elevation="low" xstyle={styles.headerCard}>
        <Stack gap={2}>
          <Text size="sm" weight="semibold" color="primary">
            Public Site Link
          </Text>
          <HStack gap={2} align="center">
            <Stack xstyle={styles.urlBox}>
              <Text size="sm" color="secondary">
                {publicUrl}
              </Text>
            </Stack>
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <Check size={15} /> : <Copy size={15} />}
              label={copied ? 'Copied' : 'Copy'}
              onClick={handleCopyUrl}
            />
          </HStack>
        </Stack>
      </Card>

      {/* Public Section Controls */}
      <Card padding={4} elevation="low" xstyle={styles.headerCard}>
        <Stack gap={2}>
          <Stack gap={1}>
            <Heading level={2} weight="bold">
              Public Visibility Controls
            </Heading>
            <Text size="sm" color="secondary">
              Choose which sections visitors can see without logging in. Friends, Messenger, Saved, Activity Log, and Notifications are always private.
            </Text>
          </Stack>

          <Divider />

          <Stack>
            {SECTION_META.map((sec, idx) => {
              const Icon = sec.icon;
              const isOn = publicSections[sec.key];
              return (
                <Stack key={sec.key}>
                  {idx > 0 && <Divider />}
                  <Stack xstyle={styles.sectionRow}>
                    <Stack xstyle={styles.sectionMeta}>
                      <Stack xstyle={styles.iconCircle}>
                        <Icon size={18} />
                      </Stack>
                      <Stack gap={0}>
                        <HStack gap={2} align="center">
                          <Text size="sm" weight="semibold" color="primary">
                            {sec.label}
                          </Text>
                          {isOn ? (
                            <Badge label="Public" variant="blue" />
                          ) : (
                            <Badge label="Hidden" />
                          )}
                        </HStack>
                        <Text size="xsm" color="secondary">
                          {sec.description}
                        </Text>
                      </Stack>
                    </Stack>

                    <Switch
                      label={`Toggle ${sec.label}`}
                      isLabelHidden
                      value={isOn}
                      isDisabled={savingKey === sec.key}
                      onChange={() => handleToggleSection(sec.key)}
                    />
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      </Card>

      {/* Manage New / Admin Posts */}
      <Card padding={4} elevation="low" xstyle={styles.headerCard}>
        <Stack gap={2}>
          <HStack justify="between" align="center" wrap="wrap" gap={2}>
            <Stack gap={0}>
              <Heading level={2} weight="bold">
                Your New Posts
              </Heading>
              <Text size="xsm" color="secondary">
                You can also hide or show any archived post directly from the feed using its ••• menu.
              </Text>
            </Stack>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={15} />}
              label="Create"
              onClick={() => setComposerOpen(true)}
            />
          </HStack>

          <Divider />

          {userPosts.length === 0 ? (
            <Text size="sm" color="secondary">
              No custom posts yet. Click &quot;New Post&quot; to publish something.
            </Text>
          ) : (
            <Stack>
              {userPosts.map((post, idx) => {
                const isHidden = hiddenPostIds.includes(post.id);
                const busy = busyPostId === post.id;
                return (
                  <Stack key={post.id}>
                    {idx > 0 && <Divider />}
                    <Stack xstyle={styles.postRow}>
                      <Stack xstyle={styles.postText} gap={1}>
                        <HStack gap={2} align="center" wrap="wrap">
                          <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                            {post.text || `${post.media?.length || 0} attachment(s)`}
                          </Text>
                          {isHidden && <Badge label="Hidden" />}
                        </HStack>
                        <Text size="xsm" color="secondary">
                          {formatShortDate(post.timestamp)} · {post.media?.length || 0} media
                        </Text>
                      </Stack>

                      <HStack gap={2}>
                        <Button
                          size="sm"
                          variant="secondary"
                          isDisabled={busy}
                          icon={isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                          label={isHidden ? 'Show' : 'Hide'}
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
                          isDisabled={busy}
                          icon={<Trash2 size={14} />}
                          label="Delete post"
                          isIconOnly
                          onClick={() => handleDeleteUserPost(post.id)}
                        />
                      </HStack>
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          )}
        </Stack>
      </Card>

      <PostComposerModal isOpen={composerOpen} onClose={() => setComposerOpen(false)} />
    </Stack>
  );
}
