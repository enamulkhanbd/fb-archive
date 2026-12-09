import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Users, MessageSquare, FileText } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { GroupDetail } from '../types/archive';
import { formatFullDate, formatShortDate, getAvatarGradient } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';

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
    return <div className="max-w-4xl mx-auto p-10 text-center text-fb-text-light">Loading group...</div>;
  }

  if (error || !group) {
    return (
      <div className="max-w-4xl mx-auto fb-card p-8 text-center space-y-3">
        <p className="text-fb-text-light">No posts or comments archived for this group.</p>
        <Link to="/groups" className="fb-btn-primary inline-block">
          Back to Groups
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-16">
      {/* Group Cover Header (Present-Day Facebook Group Style) */}
      <div className="fb-card overflow-hidden mb-4">
        <div
          className={`h-44 sm:h-56 bg-gradient-to-br ${getAvatarGradient(
            group.name
          )} relative flex items-end p-5`}
        >
          <Link
            to="/groups"
            className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Groups</span>
          </Link>
        </div>

        <div className="px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">{group.name}</h1>
            {group.isAdmin && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-fb-light dark:bg-fb-blue/20 text-fb-blue">
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </span>
            )}
          </div>
          <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light mt-1 flex flex-wrap items-center gap-2">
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

          <div className="flex gap-2 mt-4 pt-2 border-t border-fb-gray-hover dark:border-fb-dm-border">
            <button
              onClick={() => setTab('posts')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
                tab === 'posts'
                  ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                  : 'text-fb-text-light dark:text-fb-dm-text-light hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Discussion ({group.posts.length})</span>
            </button>
            <button
              onClick={() => setTab('comments')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
                tab === 'comments'
                  ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                  : 'text-fb-text-light dark:text-fb-dm-text-light hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Your Comments ({group.comments.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Discussion Posts */}
      {tab === 'posts' && (
        <div className="max-w-[680px] mx-auto">
          {group.posts.length === 0 ? (
            <div className="fb-card p-8 text-center text-fb-text-light">
              No posts in this group. Check the &ldquo;Your Comments&rdquo; tab!
            </div>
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
        </div>
      )}

      {/* Group Comments */}
      {tab === 'comments' && (
        <div className="space-y-3">
          {group.comments.length === 0 ? (
            <div className="fb-card p-8 text-center text-fb-text-light">
              No comments recorded in this group.
            </div>
          ) : (
            <>
              {group.comments.slice(0, visibleComments).map(c => (
                <div key={c.id} className="fb-card p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-fb-text-light dark:text-fb-dm-text-light mb-1.5">
                    <span className="font-semibold text-fb-text dark:text-fb-dm-text">
                      {c.title || c.author}
                    </span>
                    <span>{formatFullDate(c.timestamp)}</span>
                  </div>
                  {c.text && (
                    <p className="text-sm text-fb-text dark:text-fb-dm-text bg-fb-gray dark:bg-fb-dm-hover rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap">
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
