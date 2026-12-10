import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { ArrowLeft, ShieldCheck, Users, MessageSquare, FileText } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { GroupDetail } from '../types/archive';
import { formatFullDate, formatShortDate, getAvatarGradient } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const styles = stylex.create({
  stateWrap: {
    maxWidth: '896px',
    marginInline: 'auto',
    paddingInline: '16px',
    paddingTop: '24px',
  },
  topBand: {
    backgroundColor: colorVars['--color-background-surface'],
    boxShadow: shadowVars['--shadow-low'],
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  inner: {
    maxWidth: '1024px',
    marginInline: 'auto',
  },
  cover: {
    height: {
      default: '176px',
      '@media (min-width: 640px)': '224px',
    },
    borderBottomLeftRadius: {
      default: '0px',
      '@media (min-width: 768px)': '12px',
    },
    borderBottomRightRadius: {
      default: '0px',
      '@media (min-width: 768px)': '12px',
    },
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-end',
    padding: '20px',
  },
  backChip: {
    position: 'absolute',
    top: '16px',
    left: '16px',
    paddingBlock: '6px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: {
      default: 'rgba(0, 0, 0, 0.48)',
      ':hover': 'rgba(0, 0, 0, 0.68)',
    },
    color: '#FFFFFF',
    fontSize: '12px',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    textDecoration: 'none',
    backdropFilter: 'blur(6px)',
  },
  headerInfo: {
    paddingInline: {
      default: '16px',
      '@media (min-width: 640px)': '32px',
    },
    paddingTop: '16px',
  },
  metaLine: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px',
    marginTop: '6px',
    paddingBottom: '16px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    fontSize: '14px',
    color: colorVars['--color-text-secondary'],
  },
  tabRow: {
    display: 'flex',
    gap: '4px',
    paddingTop: '4px',
  },
  tabBtn: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    paddingBlock: '12px',
    paddingInline: '16px',
    fontSize: '14px',
    fontWeight: 600,
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
  },
  tabBtnActive: {
    color: colorVars['--color-accent'],
    backgroundColor: {
      default: 'transparent',
      ':hover': 'transparent',
    },
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: '8px',
    right: '8px',
    height: '3px',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
    backgroundColor: colorVars['--color-accent'],
  },
  feedWrap: {
    maxWidth: '680px',
    marginInline: 'auto',
    paddingInline: '12px',
    paddingTop: '16px',
  },
  commentStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  commentBubble: {
    marginTop: '8px',
    paddingBlock: '10px',
    paddingInline: '14px',
    borderRadius: '16px',
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '16px',
  },
});

export default function GroupDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: group, loading, error } = useArchiveData<GroupDetail>(
    slug ? `groups/by-group/${slug}.json` : null
  );
  const [tab, setTab] = useState<'posts' | 'comments'>('posts');
  const [visiblePosts, setVisiblePosts] = useState(25);
  const [visibleComments, setVisibleComments] = useState(40);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  if (loading) {
    return (
      <div {...stylex.props(styles.stateWrap)}>
        <PostSkeleton count={3} />
      </div>
    );
  }

  if (error || !group) {
    return (
      <div {...stylex.props(styles.stateWrap)}>
        <EmptyState
          icon={<Users size={24} />}
          title="No archived activity in this group"
          description="You joined this group, but there are no exported posts or comments from you in it."
          action={
            <Link to="/groups" style={{ textDecoration: 'none' }}>
              <Button variant="primary" label="Back to Groups" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <div {...stylex.props(styles.topBand)}>
        <div {...stylex.props(styles.inner)}>
          <div
            {...stylex.props(styles.cover)}
            style={{ backgroundImage: getAvatarGradient(group.name) }}
          >
            <Link to="/groups" {...stylex.props(styles.backChip)}>
              <ArrowLeft size={15} />
              <span>All Groups</span>
            </Link>
          </div>

          <div {...stylex.props(styles.headerInfo)}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <Heading level={1} weight="bold">
                {group.name}
              </Heading>
              {group.isAdmin && (
                <Badge variant="blue" icon={<ShieldCheck size={13} />} label="Admin" />
              )}
            </div>

            <div {...stylex.props(styles.metaLine)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Users size={15} /> Facebook Group
              </span>
              {group.joinedAt > 0 && (
                <>
                  <span>·</span>
                  <span>Joined {formatShortDate(group.joinedAt)}</span>
                </>
              )}
              <span>·</span>
              <span>{group.posts.length} posts</span>
              <span>·</span>
              <span>{group.comments.length} comments</span>
            </div>

            <div {...stylex.props(styles.tabRow)} role="tablist">
              {([
                { id: 'posts', label: 'Discussion', count: group.posts.length, icon: FileText },
                { id: 'comments', label: 'Your Comments', count: group.comments.length, icon: MessageSquare },
              ] as const).map(t => {
                const Icon = t.icon;
                const isActive = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setTab(t.id)}
                    {...stylex.props(styles.tabBtn, isActive && styles.tabBtnActive)}
                  >
                    <Icon size={16} />
                    <span>{t.label}</span>
                    <Badge variant={isActive ? 'blue' : 'neutral'} label={String(t.count)} />
                    {isActive && <span {...stylex.props(styles.tabBar)} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div {...stylex.props(styles.feedWrap)}>
        {tab === 'posts' && (
          <>
            {group.posts.length === 0 ? (
              <EmptyState
                icon={<FileText size={24} />}
                title="No posts in this group"
                description='Switch to the "Your Comments" tab to view your comments here.'
              />
            ) : (
              <>
                {group.posts.slice(0, visiblePosts).map(post => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onOpenLightbox={(items, index) => setLightbox({ items, index })}
                  />
                ))}
                {visiblePosts < group.posts.length && (
                  <div {...stylex.props(styles.centerWrap)}>
                    <Button
                      variant="primary"
                      size="lg"
                      label={`Load More (${group.posts.length - visiblePosts} remaining)`}
                      onClick={() => setVisiblePosts(v => v + 25)}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === 'comments' && (
          <div {...stylex.props(styles.commentStack)}>
            {group.comments.length === 0 ? (
              <EmptyState
                icon={<MessageSquare size={24} />}
                title="No comments recorded"
                description="No comments from you were exported for this group."
              />
            ) : (
              <>
                {group.comments.slice(0, visibleComments).map(c => (
                  <Card key={c.id} padding={4} elevation="low">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <Text size="xsm" weight="semibold" color="primary">
                        {c.title || c.author}
                      </Text>
                      <Text size="xsm" color="secondary">
                        {formatFullDate(c.timestamp)}
                      </Text>
                    </div>
                    {c.text && <p {...stylex.props(styles.commentBubble)}>{c.text}</p>}
                  </Card>
                ))}
                {visibleComments < group.comments.length && (
                  <div {...stylex.props(styles.centerWrap)}>
                    <Button
                      variant="primary"
                      size="lg"
                      label={`Load More Comments (${group.comments.length - visibleComments} remaining)`}
                      onClick={() => setVisibleComments(v => v + 40)}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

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
