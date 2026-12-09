import { NavLink } from 'react-router-dom';
import {
  Users,
  Clock,
  Bookmark,
  Tv,
  Flag,
  Calendar,
  Image as ImageIcon,
  MessageCircle,
  Activity,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCount } from '../../utils/format';
import Avatar from '../Avatar';

export default function LeftSidebar() {
  const { manifest } = useAuth();
  const userName = manifest?.profile.name || 'Enamul Khan';
  const userAvatar = manifest?.profile.avatar || '';
  const counts = manifest?.counts;

  const items = [
    { to: '/friends', label: 'Friends', icon: UserCheck, color: 'text-sky-500', badge: counts?.friends },
    { to: '/memories', label: 'Memories', icon: Clock, color: 'text-blue-500' },
    { to: '/saved', label: 'Saved', icon: Bookmark, color: 'text-purple-500', badge: counts?.savedItems },
    { to: '/groups', label: 'Groups', icon: Users, color: 'text-fb-blue', badge: counts?.groups },
    { to: '/watch', label: 'Video', icon: Tv, color: 'text-cyan-500', badge: counts?.videos },
    { to: '/photos', label: 'Photos & Albums', icon: ImageIcon, color: 'text-emerald-500', badge: counts?.photos },
    { to: '/stories', label: 'Stories Archive', icon: Sparkles, color: 'text-pink-500', badge: counts?.stories },
    { to: '/messenger', label: 'Messenger', icon: MessageCircle, color: 'text-indigo-500', badge: counts?.messageThreads },
    { to: '/pages', label: 'Pages', icon: Flag, color: 'text-orange-500', badge: counts?.pagesLiked },
    { to: '/events', label: 'Events', icon: Calendar, color: 'text-rose-500', badge: counts?.events },
    { to: '/activity', label: 'Activity Log', icon: Activity, color: 'text-amber-500' },
  ];

  return (
    <aside className="hidden lg:block w-[280px] shrink-0 sticky top-16 h-[calc(100vh-4.5rem)] overflow-y-auto pr-1">
      <nav className="space-y-0.5">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex items-center gap-3 px-2.5 py-2 rounded-xl font-medium text-[15px] transition-colors ${
              isActive
                ? 'bg-fb-light dark:bg-fb-blue/15 text-fb-blue'
                : 'text-fb-text dark:text-fb-dm-text hover:bg-fb-gray-hover dark:hover:bg-fb-dm-hover'
            }`
          }
        >
          <Avatar src={userAvatar} name={userName} size="sm" />
          <span className="truncate font-semibold">{userName}</span>
        </NavLink>

        {items.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl font-medium text-[15px] transition-colors ${
                  isActive
                    ? 'bg-fb-light dark:bg-fb-blue/15 text-fb-blue'
                    : 'text-fb-text dark:text-fb-dm-text hover:bg-fb-gray-hover dark:hover:bg-fb-dm-hover'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-6 h-6 shrink-0 ${item.color}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="text-xs text-fb-text-light dark:text-fb-dm-text-light font-normal">
                  {formatCount(item.badge)}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-6 px-3 pt-4 border-t border-fb-gray-dark/60 dark:border-fb-dm-border text-xs text-fb-text-light dark:text-fb-dm-text-light space-y-1">
        <p className="font-semibold">Personal Facebook Archive</p>
        <p>100% private · Your exported data</p>
      </div>
    </aside>
  );
}
