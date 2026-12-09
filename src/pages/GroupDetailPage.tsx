import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Users, MessageSquare, FileText } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { GroupDetail } from '../types/archive';
import { formatFullDate, formatShortDate, getAvatarGradient } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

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
      <div className="max-w-4xl mx-auto px-4 pt-6">
        <PostSkeleton count={3} />
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-6">
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No archived activity in this group"
          description="You joined this group, but there are no exported posts or comments from you in it."
          action={
            <Link to="/groups" className="fb-btn-primary inline-block">
              Back to Groups
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {/* Full-Bleed White Top Band (Authentic Facebook Group Header) */}
      <div className="bg-white dark:bg-fb-dm-card shadow-fb-card border-b fb-divider">
        <div className="max-w-5xl mx-auto">
          <div
            className={`h-44 sm:h-56 md:rounded-b-xl bg-gradient-to-br ${getAvatarGradient(
              group.name
            )} relative flex items-end p-5`}
          >
            <Link
              to="/groups"
              className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Groups</span>
            </Link>
          </div>

          <div className="px-4 sm:px-8 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-fb-text dark:text-fb-dm-text">
                {group.name}
              </h1>
              {group.isAdmin && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-fb-light dark:bg-fb-blue/20 text-fb-blue">
                  <ShieldCheck className="w-3.5 h-3.5" /> Admin
                </span>
              )}
            </div>
            <p className="text-sm fb-muted mt-1 flex flex-wrap items-center gap-2 pb-4 border-b fb-divider">
              <span className="inline-flex items-center gap-1">
                <Users className="w-4 h-4" /> Facebook Group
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
            </p>

            {/* Unified Underline Tabs */}
            <div className="flex gap-1 pt-1">
              {([
                { id: 'posts', label: 'Discussion', count: group.posts.length, icon: FileText },
                { id: 'comments', label: 'Your Comments', count: group.comments.length, icon: MessageSquare },
              ] as const).map(t => {
                const Icon = t.icon;
                const isActive = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`relative px-4 py-3 text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                      isActive
                        ? 'text-fb-blue'
                        : 'fb-muted hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                          : 'bg-fb-gray dark:bg-fb-dm-hover fb-muted'
                      }`}
                    >
                      {t.count}
                    </span>
                    {isActive && (
                      <span className="absolute bottom-0 left-2 right-2 h-[3px] bg-fb-blue rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Group Content */}
      <div className="max-w-[680px] mx-auto px-3 sm:px-4 pt-4">
        {tab === 'posts' && (
          <>
            {group.posts.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-6 h-6" />}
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
                  <div className="text-center mt-4">
                    <button
                      onClick={() => setVisiblePosts(v => v + 25)}
                      className="fb-btn-primary px-6"
                    >
                      Load More ({group.posts.length - visiblePosts} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === 'comments' && (
          <div className="space-y-3">
            {group.comments.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="No comments recorded"
                description="No comments from you were exported for this group."
              />
            ) : (
              <>
                {group.comments.slice(0, visibleComments).map(c => (
                  <div key={c.id} className="fb-card p-4">
                    <div className="flex items-center justify-between gap-2 text-xs fb-muted mb-1.5">
                      <span className="font-semibold text-fb-text dark:text-fb-dm-text">
                        {c.title || c.author}
                      </span>
                      <span className="shrink-0">{formatFullDate(c.timestamp)}</span>
                    </div>
                    {c.text && (
                      <p className="text-sm text-fb-text dark:text-fb-dm-text bg-fb-gray dark:bg-fb-dm-hover rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap">
                        {c.text}
                      </p>
                    )}
                  </div>
                ))}
                {visibleComments < group.comments.length && (
                  <div className="text-center mt-4">
                    <button
                      onClick={() => setVisibleComments(v => v + 40)}
                      className="fb-btn-primary px-6"
                    >
                      Load More Comments ({group.comments.length - visibleComments} remaining)
                    </button>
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
