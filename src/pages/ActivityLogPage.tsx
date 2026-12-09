import { useState, useEffect } from 'react';
import { Activity, MessageSquare, ThumbsUp, Bell, Search as SearchIcon } from 'lucide-react';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import {
  ActivityComment,
  ActivityReaction,
  ArchiveNotification,
  SearchHistoryItem,
} from '../types/archive';
import { formatFullDate, formatCount } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';

type ActivityTab = 'comments' | 'reactions' | 'notifications' | 'searches';

const REACTION_EMOJI: Record<string, string> = {
  LIKE: '👍',
  LOVE: '❤️',
  HAHA: '😆',
  WOW: '😮',
  SORRY: '😢',
  ANGER: '😡',
  CARE: '🤗',
};

export default function ActivityLogPage() {
  const [tab, setTab] = useState<ActivityTab>('comments');

  const { data: commentsIdx } = useArchiveData<{ total: number; totalPages: number }>(
    'activity/comments-index.json'
  );
  const { data: reactionsIdx } = useArchiveData<{
    total: number;
    totalPages: number;
    breakdown: Record<string, number>;
  }>('activity/reactions-index.json');
  const { data: notifications } = useArchiveData<ArchiveNotification[]>(
    tab === 'notifications' ? 'activity/notifications.json' : null
  );
  const { data: searches } = useArchiveData<SearchHistoryItem[]>(
    tab === 'searches' ? 'activity/search-history.json' : null
  );

  const [commentPage, setCommentPage] = useState(1);
  const [comments, setComments] = useState<ActivityComment[]>([]);
  const [reactionPage, setReactionPage] = useState(1);
  const [reactions, setReactions] = useState<ActivityReaction[]>([]);

  useEffect(() => {
    if (tab !== 'comments') return;
    let cancelled = false;
    fetchArchiveJson<ActivityComment[]>(`activity/comments-page-${commentPage}.json`).then(batch => {
      if (!cancelled) setComments(prev => (commentPage === 1 ? batch : [...prev, ...batch]));
    });
    return () => {
      cancelled = true;
    };
  }, [tab, commentPage]);

  useEffect(() => {
    if (tab !== 'reactions') return;
    let cancelled = false;
    fetchArchiveJson<ActivityReaction[]>(`activity/reactions-page-${reactionPage}.json`).then(batch => {
      if (!cancelled) setReactions(prev => (reactionPage === 1 ? batch : [...prev, ...batch]));
    });
    return () => {
      cancelled = true;
    };
  }, [tab, reactionPage]);

  return (
    <div className="max-w-[1000px] mx-auto space-y-4">
      <PageHeader
        icon={<Activity className="w-6 h-6" />}
        iconBgClass="bg-amber-100 dark:bg-amber-950/50 text-amber-500"
        title="Activity Log"
        subtitle={`${formatCount(commentsIdx?.total || 0)} comments · ${formatCount(reactionsIdx?.total || 0)} reactions`}
        tabs={[
          { id: 'comments', label: 'Comments', count: formatCount(commentsIdx?.total || 0), icon: <MessageSquare className="w-4 h-4" /> },
          { id: 'reactions', label: 'Reactions', count: formatCount(reactionsIdx?.total || 0), icon: <ThumbsUp className="w-4 h-4" /> },
          { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
          { id: 'searches', label: 'Search History', icon: <SearchIcon className="w-4 h-4" /> },
        ]}
        activeTab={tab}
        onTabChange={setTab}
      />

      {/* COMMENTS */}
      {tab === 'comments' && (
        <div className="space-y-2.5">
          {comments.map(c => (
            <div key={c.id} className="fb-card p-4">
              <div className="flex items-center justify-between gap-2 text-xs fb-muted mb-1.5">
                <span className="font-semibold text-fb-text dark:text-fb-dm-text">{c.title}</span>
                <span className="shrink-0">{formatFullDate(c.timestamp)}</span>
              </div>
              {c.text && (
                <p className="text-sm text-fb-text dark:text-fb-dm-text bg-fb-gray dark:bg-fb-dm-hover rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap">
                  {c.text}
                </p>
              )}
            </div>
          ))}
          {commentsIdx && commentPage < commentsIdx.totalPages && (
            <div className="text-center pt-2">
              <button
                onClick={() => setCommentPage(p => p + 1)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More Comments ({comments.length} / {formatCount(commentsIdx.total)})
              </button>
            </div>
          )}
        </div>
      )}

      {/* REACTIONS */}
      {tab === 'reactions' && (
        <div className="space-y-4">
          {reactionsIdx?.breakdown && (
            <div className="fb-card p-4 flex flex-wrap gap-2">
              {Object.entries(reactionsIdx.breakdown)
                .sort((a, b) => b[1] - a[1])
                .map(([type, count]) => (
                  <div
                    key={type}
                    className="px-3 py-1.5 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>{REACTION_EMOJI[type] || '👍'}</span>
                    <span>{type}</span>
                    <span className="text-fb-blue">{formatCount(count)}</span>
                  </div>
                ))}
            </div>
          )}

          <div className="fb-card divide-y fb-divider">
            {reactions.map((r, idx) => (
              <div key={idx} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg">{REACTION_EMOJI[r.reaction] || '👍'}</span>
                  <span className="truncate">{r.title}</span>
                </div>
                <span className="text-xs fb-muted shrink-0">{formatFullDate(r.timestamp)}</span>
              </div>
            ))}
          </div>

          {reactionsIdx && reactionPage < reactionsIdx.totalPages && (
            <div className="text-center pt-2">
              <button
                onClick={() => setReactionPage(p => p + 1)}
                className="fb-btn-primary px-6 py-2.5"
              >
                Load More Reactions ({formatCount(reactions.length)} / {formatCount(reactionsIdx.total)})
              </button>
            </div>
          )}
        </div>
      )}

      {/* NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="fb-card divide-y fb-divider">
          {(notifications || []).map(n => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-3">
              <p className="text-sm leading-relaxed">{n.text}</p>
              <span className="text-xs fb-muted shrink-0">{formatFullDate(n.timestamp)}</span>
            </div>
          ))}
        </div>
      )}

      {/* SEARCH HISTORY */}
      {tab === 'searches' && (
        <div className="fb-card divide-y fb-divider">
          {(searches || []).map(s => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium">
                <SearchIcon className="w-4 h-4 fb-muted" />
                <span>{s.query}</span>
              </div>
              <span className="text-xs fb-muted shrink-0">{formatFullDate(s.timestamp)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
