import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Users, Search, ShieldCheck, MessageSquare, FileText } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import type { GroupSummary, GroupPost } from '../types/archive';
import { formatCount, getAvatarGradient, getInitials } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton } from '../components/ui/Skeleton';

const styles = stylex.create({
  shell: {
    maxWidth: '1152px',
    marginInline: 'auto',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 1024px)': '4fr 8fr',
    },
    gap: '20px',
    alignItems: 'start',
  },
  sidebarSticky: {
    position: {
      default: 'static',
      '@media (min-width: 1024px)': 'sticky',
    },
    top: '68px',
    maxHeight: {
      default: 'none',
      '@media (min-width: 1024px)': 'calc(100vh - 84px)',
    },
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarInner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxHeight: {
      default: 'none',
      '@media (min-width: 1024px)': 'calc(100vh - 116px)',
    },
  },
  searchWrap: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: '11px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colorVars['--color-icon-secondary'],
    pointerEvents: 'none',
    display: 'flex',
  },
  searchInput: {
    width: '100%',
    height: '36px',
    paddingLeft: '34px',
    paddingRight: '12px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '13px',
    outline: 'none',
  },
  listScroll: {
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    paddingRight: '4px',
    flex: 1,
  },
  sectionLabel: {
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: colorVars['--color-text-secondary'],
    paddingInline: '8px',
    marginBottom: '6px',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  groupRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  groupAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: radiusVars['--radius-element'],
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  feedHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '12px',
    paddingInline: '4px',
  },
  loadMoreWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '16px',
  },
});

export default function GroupsPage() {
  const { data: groupsIndex, loading: indexLoading } = useArchiveData<{
    totalGroups: number;
    totalPosts: number;
    totalComments: number;
    groups: GroupSummary[];
  }>('groups/index.json');
  const { data: feedIndex } = useArchiveData<{ total: number; totalPages: number }>('groups/feed-index.json');

  const [groupQuery, setGroupQuery] = useState('');
  const [feedPage, setFeedPage] = useState(1);
  const [feedPosts, setFeedPosts] = useState<GroupPost[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingFeed(true);
    fetchArchiveJson<GroupPost[]>(`groups/feed-page-${feedPage}.json`)
      .then(batch => {
        if (cancelled) return;
        setFeedPosts(prev => (feedPage === 1 ? batch : [...prev, ...batch]));
      })
      .finally(() => {
        if (!cancelled) setLoadingFeed(false);
      });
    return () => {
      cancelled = true;
    };
  }, [feedPage]);

  const filteredGroups = useMemo(() => {
    const q = groupQuery.trim().toLowerCase();
    const list = groupsIndex?.groups || [];
    if (!q) return list;
    return list.filter(g => g.name.toLowerCase().includes(q));
  }, [groupsIndex, groupQuery]);

  const adminedGroups = filteredGroups.filter(g => g.isAdmin);
  const joinedGroups = filteredGroups.filter(g => !g.isAdmin);

  return (
    <div {...stylex.props(styles.shell)}>
      <div {...stylex.props(styles.grid)}>
        <aside {...stylex.props(styles.sidebarSticky)}>
          <Card padding={4} elevation="low">
            <div {...stylex.props(styles.sidebarInner)}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={22} color="var(--color-accent)" />
                  <Heading level={1} weight="bold">
                    Groups
                  </Heading>
                </div>
                <Text size="xsm" color="secondary">
                  {formatCount(groupsIndex?.totalGroups || 0)} groups ·{' '}
                  {formatCount(groupsIndex?.totalPosts || 0)} posts ·{' '}
                  {formatCount(groupsIndex?.totalComments || 0)} comments
                </Text>
              </div>

              <div {...stylex.props(styles.searchWrap)}>
                <span {...stylex.props(styles.searchIcon)}>
                  <Search size={15} />
                </span>
                <input
                  type="search"
                  value={groupQuery}
                  onChange={e => setGroupQuery(e.target.value)}
                  placeholder="Search your groups..."
                  aria-label="Search your groups"
                  {...stylex.props(styles.searchInput)}
                />
              </div>

              <div {...stylex.props(styles.listScroll)}>
                {indexLoading ? (
                  <Text size="sm" color="secondary" justify="center">
                    Loading groups...
                  </Text>
                ) : (
                  <>
                    {adminedGroups.length > 0 && (
                      <div>
                        <div {...stylex.props(styles.sectionLabel)}>
                          <ShieldCheck size={13} color="var(--color-accent)" />
                          <span>Groups you manage ({adminedGroups.length})</span>
                        </div>
                        {adminedGroups.map(g => (
                          <GroupListItem key={g.slug} group={g} />
                        ))}
                      </div>
                    )}

                    <div>
                      <div {...stylex.props(styles.sectionLabel)}>
                        Groups you&apos;ve joined ({joinedGroups.length})
                      </div>
                      {joinedGroups.slice(0, 120).map(g => (
                        <GroupListItem key={g.slug} group={g} />
                      ))}
                      {joinedGroups.length > 120 && (
                        <Text size="xsm" color="secondary" display="block" style={{ padding: '8px' }}>
                          Use search above to find among {formatCount(joinedGroups.length)} groups.
                        </Text>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </Card>
        </aside>

        <section>
          <div {...stylex.props(styles.feedHeader)}>
            <Heading level={2} weight="bold">
              Recent Group Activity Feed
            </Heading>
            <Text size="xsm" color="secondary">
              Showing {feedPosts.length} of {formatCount(feedIndex?.total || 0)} posts
            </Text>
          </div>

          {feedPosts.length === 0 && loadingFeed ? (
            <PostSkeleton count={3} />
          ) : (
            feedPosts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                onOpenLightbox={(items, index) => setLightbox({ items, index })}
              />
            ))
          )}

          {feedIndex && feedPage < feedIndex.totalPages && (
            <div {...stylex.props(styles.loadMoreWrap)}>
              <Button
                variant="primary"
                size="lg"
                isLoading={loadingFeed}
                label={loadingFeed ? 'Loading...' : 'Load More Group Posts'}
                onClick={() => setFeedPage(p => p + 1)}
              />
            </div>
          )}
        </section>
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

function GroupListItem({ group }: { group: GroupSummary }) {
  const hasDetail = group.postCount > 0 || group.commentCount > 0;
  const content = (
    <div {...stylex.props(styles.groupRow)}>
      <div
        {...stylex.props(styles.groupAvatar)}
        style={{ backgroundImage: getAvatarGradient(group.name) }}
      >
        {getInitials(group.name)}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">
          {group.name}
        </Text>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <FileText size={11} /> {group.postCount}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <MessageSquare size={11} /> {group.commentCount}
          </span>
        </div>
      </div>
    </div>
  );

  return hasDetail ? (
    <Link to={`/groups/${group.slug}`} style={{ display: 'block', textDecoration: 'none' }}>
      {content}
    </Link>
  ) : (
    <div style={{ opacity: 0.7 }}>{content}</div>
  );
}
