import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Users, Search, ShieldCheck, MessageSquare, FileText } from 'lucide-react';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import { GroupSummary, GroupPost } from '../types/archive';
import { formatCount, getAvatarGradient, getInitials } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';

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
    <div className="max-w-6xl mx-auto pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Groups Directory (Facebook Groups Sidebar) */}
        <aside className="lg:col-span-4 fb-card p-4 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] flex flex-col">
          <div className="mb-3">
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text flex items-center gap-2">
              <Users className="w-6 h-6 text-fb-blue" />
              <span>Groups</span>
            </h1>
            <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-0.5">
              {formatCount(groupsIndex?.totalGroups || 0)} groups · {formatCount(groupsIndex?.totalPosts || 0)} posts · {formatCount(groupsIndex?.totalComments || 0)} comments
            </p>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-fb-text-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={groupQuery}
              onChange={e => setGroupQuery(e.target.value)}
              placeholder="Search your groups..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
            />
          </div>

          <div className="overflow-y-auto space-y-4 pr-1 flex-1">
            {indexLoading ? (
              <p className="text-sm text-fb-text-light text-center py-6">Loading groups...</p>
            ) : (
              <>
                {adminedGroups.length > 0 && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-fb-text-light dark:text-fb-dm-text-light px-2 mb-1.5 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-fb-blue" />
                      <span>Groups you manage ({adminedGroups.length})</span>
                    </h2>
                    <div className="space-y-1">
                      {adminedGroups.map(g => (
                        <GroupListItem key={g.slug} group={g} />
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-fb-text-light dark:text-fb-dm-text-light px-2 mb-1.5">
                    Groups you&apos;ve joined ({joinedGroups.length})
                  </h2>
                  <div className="space-y-1">
                    {joinedGroups.slice(0, 120).map(g => (
                      <GroupListItem key={g.slug} group={g} />
                    ))}
                    {joinedGroups.length > 120 && (
                      <p className="text-xs text-fb-text-light px-2 py-2">
                        Use search above to find among {formatCount(joinedGroups.length)} groups.
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Right Pane: Your Groups Feed */}
        <section className="lg:col-span-8">
          <div className="mb-3 px-1 flex items-center justify-between">
            <h2 className="text-base font-bold text-fb-text dark:text-fb-dm-text">
              Recent Group Activity Feed
            </h2>
            <span className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
              Showing {feedPosts.length} of {formatCount(feedIndex?.total || 0)} posts
            </span>
          </div>

          {feedPosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onOpenLightbox={(items, index) => setLightbox({ items, index })}
            />
          ))}

          {feedIndex && feedPage < feedIndex.totalPages && (
            <div className="text-center mt-4">
              <button
                onClick={() => setFeedPage(p => p + 1)}
                disabled={loadingFeed}
                className="fb-btn-primary px-6 py-2.5"
              >
                {loadingFeed ? 'Loading...' : 'Load More Group Posts'}
              </button>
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
    <div className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-fb-gray dark:hover:bg-fb-dm-hover transition-colors">
      <div
        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarGradient(
          group.name
        )} text-white font-bold text-xs flex items-center justify-center shrink-0`}
      >
        {getInitials(group.name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-fb-text dark:text-fb-dm-text truncate">
          {group.name}
        </p>
        <div className="flex items-center gap-2 text-[11px] text-fb-text-light dark:text-fb-dm-text-light">
          <span className="inline-flex items-center gap-0.5">
            <FileText className="w-3 h-3" /> {group.postCount}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <MessageSquare className="w-3 h-3" /> {group.commentCount}
          </span>
        </div>
      </div>
    </div>
  );

  return hasDetail ? (
    <Link to={`/groups/${group.slug}`} className="block">
      {content}
    </Link>
  ) : (
    <div className="opacity-70">{content}</div>
  );
}
