import { Link } from 'react-router-dom';
import { Clock, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useArchiveData } from '../../hooks/useArchiveData';
import { ArchivePost, ThreadSummary } from '../../types/archive';
import { formatCount } from '../../utils/format';
import Avatar from '../Avatar';

export default function RightSidebar() {
  const { manifest } = useAuth();
  const { data: onThisDay } = useArchiveData<Record<string, ArchivePost[]>>('posts/on-this-day.json');
  const { data: msgIndex } = useArchiveData<{ threads: ThreadSummary[] }>('messages/index.json');

  const now = new Date();
  const todayKey = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayMemories = onThisDay?.[todayKey] || [];
  const counts = manifest?.counts;

  return (
    <aside className="hidden xl:block w-[290px] shrink-0 sticky top-16 h-[calc(100vh-4.5rem)] overflow-y-auto pl-1 space-y-4">
      {/* On This Day Memories */}
      <div className="fb-card p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-sm text-fb-text-light dark:text-fb-dm-text-light flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-fb-blue" />
            <span>On This Day</span>
          </h3>
          <Link to="/memories" className="text-xs font-semibold text-fb-blue hover:underline">
            See all
          </Link>
        </div>
        {todayMemories.length > 0 ? (
          <Link
            to="/memories"
            className="block p-2.5 rounded-lg bg-fb-light/70 dark:bg-fb-blue/10 hover:bg-fb-light dark:hover:bg-fb-blue/20 transition-colors"
          >
            <p className="text-sm font-semibold text-fb-text dark:text-fb-dm-text">
              {todayMemories.length} {todayMemories.length === 1 ? 'memory' : 'memories'} from this day
            </p>
            <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-1 line-clamp-2">
              {todayMemories[0].text || todayMemories[0].title || 'View photo memory'}
            </p>
          </Link>
        ) : (
          <Link
            to="/memories"
            className="block text-xs text-fb-text-light dark:text-fb-dm-text-light hover:text-fb-blue"
          >
            No posts on today&apos;s date — click to browse any date of the year.
          </Link>
        )}
      </div>

      {/* Archive Summary */}
      {counts && (
        <div className="fb-card p-3.5">
          <h3 className="font-semibold text-sm text-fb-text-light dark:text-fb-dm-text-light mb-2.5">
            Your Archive
          </h3>
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              { label: 'Posts', val: counts.posts, to: '/' },
              { label: 'Photos', val: counts.photos, to: '/photos' },
              { label: 'Groups', val: counts.groups, to: '/groups' },
              { label: 'Friends', val: counts.friends, to: '/friends' },
              { label: 'Messages', val: counts.messages, to: '/messenger' },
              { label: 'Reactions', val: counts.reactions, to: '/activity' },
            ].map(s => (
              <Link
                key={s.label}
                to={s.to}
                className="p-2 rounded-lg bg-fb-gray dark:bg-fb-dm-hover hover:bg-fb-gray-hover dark:hover:bg-fb-dm-border transition-colors"
              >
                <div className="text-sm font-bold text-fb-blue">{formatCount(s.val)}</div>
                <div className="text-[11px] text-fb-text-light dark:text-fb-dm-text-light">{s.label}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Contacts (Recent Messenger Threads) */}
      <div>
        <div className="flex items-center justify-between px-2 mb-2">
          <h3 className="font-semibold text-sm text-fb-text-light dark:text-fb-dm-text-light flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" />
            <span>Contacts</span>
          </h3>
          <Link to="/messenger" className="text-xs font-semibold text-fb-blue hover:underline">
            Messenger
          </Link>
        </div>
        <div className="space-y-0.5">
          {(msgIndex?.threads || []).slice(0, 12).map(thread => (
            <Link
              key={thread.id}
              to={`/messenger/${encodeURIComponent(thread.id)}`}
              className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-fb-gray-hover dark:hover:bg-fb-dm-hover transition-colors"
            >
              <Avatar name={thread.title} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fb-text dark:text-fb-dm-text truncate">
                  {thread.title}
                </p>
                <p className="text-[11px] text-fb-text-light dark:text-fb-dm-text-light truncate">
                  {formatCount(thread.messageCount)} messages
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
