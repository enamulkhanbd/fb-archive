import { NavLink } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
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
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../../context/AuthContext';
import { useTodayMemories } from '../../hooks/useTodayMemories';
import { formatCount } from '../../utils/format';
import Avatar from '../Avatar';

const styles = stylex.create({
  aside: {
    display: {
      default: 'none',
      '@media (min-width: 1024px)': 'block',
    },
    width: '280px',
    flexShrink: 0,
    position: 'sticky',
    top: '68px',
    height: 'calc(100vh - 76px)',
    overflowY: 'auto',
    paddingRight: '4px',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  navRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    paddingBlock: '9px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    fontSize: '15px',
    fontWeight: 500,
    color: colorVars['--color-text-primary'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    transitionProperty: 'background-color, color',
    transitionDuration: '120ms',
  },
  navRowActive: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-accent'],
    fontWeight: 600,
  },
  rowLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
  },
  truncate: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  footer: {
    marginTop: '20px',
    paddingInline: '12px',
    paddingTop: '14px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
});

export default function LeftSidebar() {
  const { manifest, isAdmin, publicSections, followerCount } = useAuth();
  const { result: todayMemories } = useTodayMemories();
  const userName = manifest?.profile.name || 'Enamul Khan';
  const userAvatar = manifest?.profile.avatar || '';
  const counts = manifest?.counts;

  const items = [
    { to: '/friends', label: 'Friends', icon: UserCheck, color: '#0EA5E9', badge: counts?.friends, show: isAdmin },
    {
      to: '/memories',
      label: 'Memories',
      icon: Clock,
      color: '#1877F2',
      badge: todayMemories.counts.total > 0 ? todayMemories.counts.total : undefined,
      show: isAdmin || publicSections.memories,
    },
    { to: '/saved', label: 'Saved', icon: Bookmark, color: '#A855F7', badge: counts?.savedItems, show: isAdmin },
    { to: '/groups', label: 'Groups', icon: Users, color: '#0866FF', badge: counts?.groups, show: isAdmin || publicSections.groups },
    { to: '/watch', label: 'Video', icon: Tv, color: '#06B6D4', badge: counts?.videos, show: isAdmin || publicSections.videos },
    { to: '/photos', label: 'Photos & Albums', icon: ImageIcon, color: '#10B981', badge: counts?.photos, show: isAdmin || publicSections.photos },
    { to: '/stories', label: 'Stories Archive', icon: Sparkles, color: '#EC4899', badge: counts?.stories, show: isAdmin || publicSections.stories },
    { to: '/messenger', label: 'Messenger', icon: MessageCircle, color: '#6366F1', badge: counts?.messageThreads, show: isAdmin },
    { to: '/pages', label: 'Pages', icon: Flag, color: '#F97316', badge: counts?.pagesLiked, show: isAdmin || publicSections.pages },
    { to: '/events', label: 'Events', icon: Calendar, color: '#F43F5E', badge: counts?.events, show: isAdmin || publicSections.events },
    { to: '/activity', label: 'Activity Log', icon: Activity, color: '#F59E0B', show: isAdmin },
  ].filter(item => item.show);

  return (
    <aside {...stylex.props(styles.aside)}>
      <nav {...stylex.props(styles.nav)} aria-label="Shortcuts">
        <NavLink to="/profile" style={{ textDecoration: 'none' }}>
          {({ isActive }) => (
            <div {...stylex.props(styles.navRow, isActive && styles.navRowActive)}>
              <span {...stylex.props(styles.rowLeft)}>
                <Avatar src={userAvatar} name={userName} size="sm" />
                <span {...stylex.props(styles.truncate)} style={{ fontWeight: 600 }}>
                  {userName}
                </span>
              </span>
              {!isAdmin && followerCount > 0 && (
                <Text size="xsm" color="secondary">
                  {formatCount(followerCount)}
                </Text>
              )}
            </div>
          )}
        </NavLink>

        {items.map(item => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} style={{ textDecoration: 'none' }}>
              {({ isActive }) => (
                <div {...stylex.props(styles.navRow, isActive && styles.navRowActive)}>
                  <span {...stylex.props(styles.rowLeft)}>
                    <Icon size={22} color={isActive ? 'currentColor' : item.color} style={{ flexShrink: 0 }} />
                    <span {...stylex.props(styles.truncate)}>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <Text size="xsm" color="secondary">
                      {formatCount(item.badge)}
                    </Text>
                  )}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div {...stylex.props(styles.footer)}>
        <Text size="xsm" weight="semibold" color="secondary">
          {isAdmin ? 'Personal Facebook Archive' : userName}
        </Text>
        <Text size="xsm" color="secondary">
          {isAdmin
            ? `${formatCount(followerCount)} followers · Admin mode`
            : `${formatCount(followerCount)} ${followerCount === 1 ? 'follower' : 'followers'}`}
        </Text>
      </div>
    </aside>
  );
}
