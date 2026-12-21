import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  Home,
  Tv,
  Users,
  UserCheck,
  Flag,
  Search,
  Bell,
  Moon,
  Sun,
  Monitor,
  LogOut,
  Clock,
  Bookmark,
  Calendar,
  Image as ImageIcon,
  Activity,
  ChevronDown,
  Download,
  Sparkles,
  User,
  Menu,
  Plus,
  Shield,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { Heading } from '@astryxdesign/core/Heading';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../../context/AuthContext';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';
import { useArchiveData, preloadArchiveJson } from '../../hooks/useArchiveData';
import type { ArchiveNotification } from '../../types/archive';
import { formatRelativeTime } from '../../utils/format';
import Avatar from '../Avatar';
import BottomSheet from '../ui/BottomSheet';
import { PostComposerModal } from '../PostComposer';
import FollowButton from '../FollowButton';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const styles = stylex.create({
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 50,
    height: 'calc(56px + env(safe-area-inset-top))',
    paddingTop: 'env(safe-area-inset-top)',
    backgroundColor: colorVars['--color-background-surface'],
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    paddingInline: {
      default: '12px',
      '@media (min-width: 768px)': '16px',
    },
  },
  headerInner: {
    height: '56px',
    maxWidth: '1440px',
    marginInline: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
  },
  leftCluster: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'flex',
    },
    alignItems: 'center',
    gap: '10px',
    width: '288px',
  },
  mobileBrandRow: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: '8px',
  },
  mobileWordmark: {
    fontSize: '28px',
    fontWeight: 800,
    letterSpacing: '-0.045em',
    lineHeight: 1,
    color: colorVars['--color-accent'],
    textDecoration: 'none',
    userSelect: 'none',
  },
  mobileHeaderActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  mobileIconBtn: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    textDecoration: 'none',
  },
  desktopRightOnly: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'flex',
    },
    alignItems: 'center',
    gap: '8px',
  },
  fbLogo: {
    width: '40px',
    height: '40px',
    borderRadius: radiusVars['--radius-full'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    textDecoration: 'none',
  },
  searchForm: {
    position: 'relative',
    flex: 1,
    maxWidth: '240px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colorVars['--color-icon-secondary'],
    pointerEvents: 'none',
    display: 'flex',
  },
  searchInput: {
    width: '100%',
    height: '40px',
    paddingLeft: '38px',
    paddingRight: '14px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: {
      default: '16px',
      '@media (min-width: 768px)': '15px',
    },
    outline: 'none',
  },
  centerNav: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'flex',
    },
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    flex: 1,
    maxWidth: '580px',
    gap: '4px',
  },
  centerTab: {
    position: 'relative',
    flex: 1,
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    color: colorVars['--color-icon-secondary'],
  },
  centerTabActive: {
    color: colorVars['--color-accent'],
  },
  centerTabHoverBox: {
    width: '100%',
    height: '44px',
    borderRadius: radiusVars['--radius-element'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  centerTabHoverBoxActive: {
    backgroundColor: {
      default: 'transparent',
      ':hover': 'transparent',
    },
  },
  activeBar: {
    position: 'absolute',
    bottom: 0,
    left: '4px',
    right: '4px',
    height: '3px',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
    backgroundColor: colorVars['--color-accent'],
  },
  rightCluster: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '8px',
    width: {
      default: 'auto',
      '@media (min-width: 768px)': '288px',
    },
  },
  iconBtn: {
    width: '40px',
    height: '40px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: {
      default: colorVars['--color-neutral'],
      ':hover': colorVars['--color-border-emphasized'],
    },
    color: colorVars['--color-icon-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    textDecoration: 'none',
    transitionProperty: 'background-color, color',
    transitionDuration: '120ms',
  },
  iconBtnActive: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-accent'],
  },
  avatarBtn: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
  },
  avatarChevron: {
    position: 'absolute',
    bottom: '-2px',
    right: '-2px',
    width: '16px',
    height: '16px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-neutral'],
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-background-surface'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: colorVars['--color-icon-primary'],
  },
  popoverNotif: {
    position: 'absolute',
    right: 0,
    top: '48px',
    width: {
      default: 'calc(100vw - 24px)',
      '@media (min-width: 640px)': '360px',
    },
    maxHeight: '75vh',
    overflowY: 'auto',
    zIndex: 60,
  },
  popoverProfile: {
    position: 'absolute',
    right: 0,
    top: '48px',
    width: {
      default: 'calc(100vw - 24px)',
      '@media (min-width: 640px)': '340px',
    },
    zIndex: 60,
  },
  popoverHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingInline: '8px',
    paddingBottom: '10px',
    marginBottom: '8px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  accentLink: {
    fontSize: '13px',
    fontWeight: 600,
    color: colorVars['--color-text-accent'],
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  notifList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  notifItem: {
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  centerMsg: {
    padding: '16px',
    textAlign: 'center',
  },
  profileCardLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    boxShadow: shadowVars['--shadow-low'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    textDecoration: 'none',
    backgroundColor: {
      default: colorVars['--color-background-surface'],
      ':hover': colorVars['--color-overlay-hover'],
    },
    marginBottom: '10px',
  },
  colMin: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  menuSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  themeBox: {
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '4px',
  },
  themeLabelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: colorVars['--color-text-primary'],
  },
  themeSegRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '4px',
  },
  themeSegBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    paddingBlock: '8px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-inner'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'transparent',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
  },
  themeSegBtnActive: {
    backgroundColor: {
      default: colorVars['--color-background-surface'],
      ':hover': colorVars['--color-background-surface'],
    },
    borderColor: colorVars['--color-border'],
    color: colorVars['--color-accent'],
    boxShadow: shadowVars['--shadow-low'],
  },
  menuRowBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBlock: '9px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'none',
    textAlign: 'left',
  },
  menuIconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-neutral'],
    color: colorVars['--color-icon-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pwaBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBlock: '9px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-accent'],
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'left',
  },
  pwaIconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-accent'],
    color: colorVars['--color-on-accent'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  mobileLinks: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    flexDirection: 'column',
    gap: '2px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    paddingTop: '6px',
    marginTop: '4px',
  },
  mobileLinkItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingBlock: '8px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    fontWeight: 500,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  mobileBottomNav: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    backgroundColor: colorVars['--color-background-surface'],
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    alignItems: 'stretch',
    justifyContent: 'space-around',
    paddingInline: 0,
    paddingBottom: 'max(6px, env(safe-area-inset-bottom))',
  },
  mobileTab: {
    position: 'relative',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    paddingTop: '8px',
    paddingBottom: '4px',
    fontSize: '10px',
    fontWeight: 600,
    textDecoration: 'none',
    color: colorVars['--color-text-secondary'],
  },
  mobileTabActive: {
    color: colorVars['--color-accent'],
  },
  mobileTabTopBar: {
    position: 'absolute',
    top: '-1px',
    left: '12%',
    right: '12%',
    height: '2.5px',
    borderBottomLeftRadius: '2px',
    borderBottomRightRadius: '2px',
    backgroundColor: colorVars['--color-accent'],
  },
});

export default function TopNav() {
  const { manifest, isAdmin, publicSections, authEnabled, logout } = useAuth();
  const { theme, setTheme, resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'none' | 'notifications' | 'profile'>('none');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
    setOpenMenu('none');
  };

  const { data: notifications } = useArchiveData<ArchiveNotification[]>(
    isAdmin && openMenu === 'notifications' ? 'activity/notifications.json' : null
  );

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const centerTabs = [
    { to: '/', label: 'Home', icon: Home, end: true, show: true },
    { to: '/watch', label: 'Video', icon: Tv, show: isAdmin || publicSections.videos },
    { to: '/groups', label: 'Groups', icon: Users, show: isAdmin || publicSections.groups },
    { to: '/friends', label: 'Friends', icon: UserCheck, show: isAdmin },
    { to: '/pages', label: 'Pages', icon: Flag, show: isAdmin || publicSections.pages },
  ].filter(t => t.show);

  const themeModes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const userName = manifest?.profile.name || 'Enamul Khan';
  const userAvatar = manifest?.profile.avatar || '';

  return (
    <>
      <header {...stylex.props(styles.header)}>
        <div {...stylex.props(styles.headerInner)}>
          {/* Mobile iOS Header: lowercase facebook wordmark + actions */}
          <div {...stylex.props(styles.mobileBrandRow)}>
            <Link to="/" {...stylex.props(styles.mobileWordmark)}>
              facebook
            </Link>
            <div {...stylex.props(styles.mobileHeaderActions)}>
              {isAdmin ? (
                <>
                  <button
                    type="button"
                    aria-label="Create post"
                    onClick={() => setComposerOpen(true)}
                    {...stylex.props(styles.mobileIconBtn)}
                  >
                    <Plus size={20} strokeWidth={2.3} />
                  </button>
                  <Link to="/search" aria-label="Search" {...stylex.props(styles.mobileIconBtn)}>
                    <Search size={19} strokeWidth={2.2} />
                  </Link>
                  <Link to="/messenger" aria-label="Messenger" {...stylex.props(styles.mobileIconBtn)}>
                    <svg viewBox="0 0 28 28" width="19" height="19" fill="currentColor" aria-hidden="true">
                      <path d="M14 2.042c6.76 0 12 4.952 12 11.64S20.76 25.322 14 25.322a13.091 13.091 0 0 1-3.474-.461.956.956 0 0 0-.641.047L7.5 25.959a.961.961 0 0 1-1.348-.849l-.065-2.134a.957.957 0 0 0-.322-.684A11.389 11.389 0 0 1 2 13.682C2 6.994 7.24 2.042 14 2.042ZM6.794 17.086a.57.57 0 0 0 .827.758l3.786-2.874a.722.722 0 0 1 .868 0l2.8 2.1a1.8 1.8 0 0 0 2.6-.481l3.525-5.592a.57.57 0 0 0-.827-.758l-3.786 2.874a.722.722 0 0 1-.868 0l-2.8-2.1a1.8 1.8 0 0 0-2.6.481Z" />
                    </svg>
                  </Link>
                </>
              ) : (
                <>
                  <FollowButton size="sm" />
                  <button
                    type="button"
                    aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    onClick={toggleTheme}
                    {...stylex.props(styles.mobileIconBtn)}
                  >
                    {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Left: Official Facebook Circle Mark + Pill Search (Desktop) */}
          <div {...stylex.props(styles.leftCluster)}>
            <Link to="/" aria-label="Home" {...stylex.props(styles.fbLogo)}>
              <svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true">
                <circle cx="18" cy="18" r="18" fill="#0866FF" />
                <path
                  fill="#FFFFFF"
                  d="M25 23l.8-5H21v-3.5c0-1.4.5-2.5 2.7-2.5H26V7.4c-1.3-.2-2.7-.4-4-.4-4.1 0-7 2.5-7 7v4h-4.5v5H15v12.7c1 .2 2 .3 3 .3s2-.1 3-.3V23h4z"
                />
              </svg>
            </Link>

            {isAdmin && (
              <form onSubmit={handleSearch} {...stylex.props(styles.searchForm)}>
                <span {...stylex.props(styles.searchIcon)}>
                  <Search size={16} />
                </span>
                <input
                  type="search"
                  value={query}
                  onFocus={() => preloadArchiveJson('search/index.json')}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search Facebook"
                  aria-label="Search Facebook Archive"
                  {...stylex.props(styles.searchInput)}
                />
              </form>
            )}
          </div>

          {/* Center: Present-Day Facebook Icon Tabs */}
          <nav {...stylex.props(styles.centerNav)} aria-label="Primary">
            {centerTabs.map(tab => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  title={tab.label}
                  style={{ textDecoration: 'none' }}
                  {...stylex.props(styles.centerTab)}
                >
                  {({ isActive }) => (
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      {...stylex.props(isActive && styles.centerTabActive)}
                    >
                      <span
                        {...stylex.props(
                          styles.centerTabHoverBox,
                          isActive && styles.centerTabHoverBoxActive
                        )}
                      >
                        <Icon
                          size={24}
                          strokeWidth={isActive ? 2.2 : 1.85}
                          fill={isActive ? 'currentColor' : 'none'}
                        />
                      </span>
                      {isActive && <span {...stylex.props(styles.activeBar)} />}
                    </div>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Admin controls or Public Follow + Theme (Desktop) */}
          <div ref={menuRef} {...stylex.props(styles.desktopRightOnly)}>
            {isAdmin ? (
              <>
                <Link to="/messenger" title="Messenger" aria-label="Messenger" {...stylex.props(styles.iconBtn)}>
                  <svg viewBox="0 0 28 28" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M14 2.042c6.76 0 12 4.952 12 11.64S20.76 25.322 14 25.322a13.091 13.091 0 0 1-3.474-.461.956.956 0 0 0-.641.047L7.5 25.959a.961.961 0 0 1-1.348-.849l-.065-2.134a.957.957 0 0 0-.322-.684A11.389 11.389 0 0 1 2 13.682C2 6.994 7.24 2.042 14 2.042ZM6.794 17.086a.57.57 0 0 0 .827.758l3.786-2.874a.722.722 0 0 1 .868 0l2.8 2.1a1.8 1.8 0 0 0 2.6-.481l3.525-5.592a.57.57 0 0 0-.827-.758l-3.786 2.874a.722.722 0 0 1-.868 0l-2.8-2.1a1.8 1.8 0 0 0-2.6.481Z" />
                  </svg>
                </Link>

                <button
                  type="button"
                  onClick={() => setOpenMenu(m => (m === 'notifications' ? 'none' : 'notifications'))}
                  title="Notifications"
                  aria-label="Notifications"
                  {...stylex.props(
                    styles.iconBtn,
                    openMenu === 'notifications' && styles.iconBtnActive
                  )}
                >
                  <Bell size={20} fill={openMenu === 'notifications' ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  onClick={() => setOpenMenu(m => (m === 'profile' ? 'none' : 'profile'))}
                  title="Account"
                  aria-label="Account"
                  {...stylex.props(styles.avatarBtn)}
                >
                  <Avatar src={userAvatar} name={userName} size="md" />
                  <span {...stylex.props(styles.avatarChevron)}>
                    <ChevronDown size={11} />
                  </span>
                </button>
              </>
            ) : (
              <>
                <FollowButton size="sm" />
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  {...stylex.props(styles.iconBtn)}
                >
                  {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
              </>
            )}

            {/* Notifications Popover */}
            {openMenu === 'notifications' && (
              <div {...stylex.props(styles.popoverNotif)}>
                <Card padding={3} elevation="high">
                  <div {...stylex.props(styles.popoverHeader)}>
                    <Heading level={3} weight="bold">
                      Notifications
                    </Heading>
                    <Link
                      to="/activity"
                      onClick={() => setOpenMenu('none')}
                      {...stylex.props(styles.accentLink)}
                    >
                      Activity Log
                    </Link>
                  </div>
                  {!notifications ? (
                    <div {...stylex.props(styles.centerMsg)}>
                      <Text size="sm" color="secondary">
                        Loading notifications...
                      </Text>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div {...stylex.props(styles.centerMsg)}>
                      <Text size="sm" color="secondary">
                        No notifications found.
                      </Text>
                    </div>
                  ) : (
                    <div {...stylex.props(styles.notifList)}>
                      {notifications.slice(0, 25).map(n => (
                        <div key={n.id} {...stylex.props(styles.notifItem)}>
                          <Text size="sm" color="primary" display="block">
                            {n.text}
                          </Text>
                          <Text size="xsm" color="accent" weight="medium" display="block">
                            {formatRelativeTime(n.timestamp)}
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* Account Popover */}
            {openMenu === 'profile' && (
              <div {...stylex.props(styles.popoverProfile)}>
                <Card padding={3} elevation="high">
                  <Link
                    to="/profile"
                    onClick={() => setOpenMenu('none')}
                    {...stylex.props(styles.profileCardLink)}
                  >
                    <Avatar src={userAvatar} name={userName} size="md" />
                    <div {...stylex.props(styles.colMin)}>
                      <Text size="base" weight="bold" color="primary" maxLines={1}>
                        {userName}
                      </Text>
                      <Text size="xsm" color="secondary">
                        See your profile
                      </Text>
                    </div>
                  </Link>

                  <div {...stylex.props(styles.menuSection)}>
                    <Link
                      to="/admin"
                      onClick={() => setOpenMenu('none')}
                      {...stylex.props(styles.menuRowBtn)}
                    >
                      <span {...stylex.props(styles.menuIconBadge)}>
                        <Shield size={18} />
                      </span>
                      <span>Admin Dashboard</span>
                    </Link>

                    {/* Display & Accessibility (3-way Light / Dark / System) */}
                    <div {...stylex.props(styles.themeBox)}>
                      <div {...stylex.props(styles.themeLabelRow)}>
                        <Moon size={16} />
                        <Text size="sm" weight="semibold" color="primary">
                          Display &amp; Accessibility
                        </Text>
                      </div>
                      <div {...stylex.props(styles.themeSegRow)} role="radiogroup" aria-label="Theme mode">
                        {themeModes.map(m => {
                          const Icon = m.icon;
                          const active = theme === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setTheme(m.id)}
                              {...stylex.props(
                                styles.themeSegBtn,
                                active && styles.themeSegBtnActive
                              )}
                            >
                              <Icon size={14} />
                              <span>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {installPrompt && (
                      <button
                        type="button"
                        onClick={handleInstallPwa}
                        {...stylex.props(styles.pwaBtn)}
                      >
                        <span {...stylex.props(styles.pwaIconBadge)}>
                          <Download size={18} />
                        </span>
                        <span>Install App (PWA)</span>
                      </button>
                    )}

                    {/* Quick links for mobile */}
                    <div {...stylex.props(styles.mobileLinks)}>
                      {[
                        { to: '/memories', label: 'Memories', icon: Clock },
                        { to: '/photos', label: 'Photos & Albums', icon: ImageIcon },
                        { to: '/stories', label: 'Stories Archive', icon: Sparkles },
                        { to: '/saved', label: 'Saved', icon: Bookmark },
                        { to: '/events', label: 'Events', icon: Calendar },
                        { to: '/activity', label: 'Activity Log', icon: Activity },
                      ].map(item => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setOpenMenu('none')}
                            {...stylex.props(styles.mobileLinkItem)}
                          >
                            <Icon size={16} color="var(--color-accent)" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>

                    {authEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu('none');
                          logout();
                        }}
                        {...stylex.props(styles.menuRowBtn)}
                      >
                        <span {...stylex.props(styles.menuIconBadge)}>
                          <LogOut size={18} />
                        </span>
                        <span>Log Out</span>
                      </button>
                    )}
                  </div>
                </Card>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav {...stylex.props(styles.mobileBottomNav)} aria-label="Mobile Navigation">
        {[
          { to: '/', label: 'Home', icon: Home, end: true, show: true },
          { to: '/watch', label: 'Video', icon: Tv, end: false, show: isAdmin || publicSections.videos },
          { to: '/friends', label: 'Friends', icon: UserCheck, end: false, show: isAdmin },
          { to: '/profile', label: 'Profile', icon: User, end: false, show: true },
          { to: '/activity', label: 'Activity', icon: Bell, end: false, show: isAdmin },
        ].filter(t => t.show).map(tab => {
          const Icon = tab.icon;
          return (
            <NavLink key={tab.to} to={tab.to} end={tab.end} style={{ flex: 1, textDecoration: 'none' }}>
              {({ isActive }) => (
                <span {...stylex.props(styles.mobileTab, isActive && styles.mobileTabActive)}>
                  {isActive && <span {...stylex.props(styles.mobileTabTopBar)} />}
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    fill={isActive && tab.to !== '/activity' ? 'currentColor' : 'none'}
                  />
                  <span>{tab.label}</span>
                </span>
              )}
            </NavLink>
          );
        })}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            style={{ flex: 1, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}
          >
            <span {...stylex.props(styles.mobileTab, mobileMenuOpen && styles.mobileTabActive)}>
              <Menu size={20} strokeWidth={mobileMenuOpen ? 2.4 : 1.9} />
              <span>Menu</span>
            </span>
          </button>
        )}
      </nav>

      {/* Mobile Menu Bottom Sheet */}
      <BottomSheet
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Menu"
      >
        <Link
          to="/profile"
          onClick={() => setMobileMenuOpen(false)}
          {...stylex.props(styles.profileCardLink)}
        >
          <Avatar src={userAvatar} name={userName} size="md" />
          <div {...stylex.props(styles.colMin)}>
            <Text size="base" weight="bold" color="primary" maxLines={1}>
              {userName}
            </Text>
            <Text size="xsm" color="secondary">
              See your profile
            </Text>
          </div>
        </Link>

        <Link
          to="/admin"
          onClick={() => setMobileMenuOpen(false)}
          {...stylex.props(styles.menuRowBtn)}
        >
          <span {...stylex.props(styles.menuIconBadge)}>
            <Shield size={18} />
          </span>
          <span>Admin Dashboard</span>
        </Link>

        {[
          { to: '/groups', label: 'Groups', icon: Users },
          { to: '/pages', label: 'Pages', icon: Flag },
          { to: '/memories', label: 'Memories', icon: Clock },
          { to: '/photos', label: 'Photos & Albums', icon: ImageIcon },
          { to: '/stories', label: 'Stories Archive', icon: Sparkles },
          { to: '/saved', label: 'Saved', icon: Bookmark },
          { to: '/events', label: 'Events', icon: Calendar },
          { to: '/activity', label: 'Activity Log', icon: Activity },
        ].map(item => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              {...stylex.props(styles.menuRowBtn)}
            >
              <span {...stylex.props(styles.menuIconBadge)}>
                <Icon size={18} />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div {...stylex.props(styles.themeBox)}>
          <div {...stylex.props(styles.themeLabelRow)}>
            <Moon size={16} />
            <Text size="sm" weight="semibold" color="primary">
              Display &amp; Accessibility
            </Text>
          </div>
          <div {...stylex.props(styles.themeSegRow)} role="radiogroup" aria-label="Theme mode">
            {themeModes.map(m => {
              const Icon = m.icon;
              const active = theme === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(m.id)}
                  {...stylex.props(styles.themeSegBtn, active && styles.themeSegBtnActive)}
                >
                  <Icon size={14} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {installPrompt && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              void handleInstallPwa();
            }}
            {...stylex.props(styles.pwaBtn)}
          >
            <span {...stylex.props(styles.pwaIconBadge)}>
              <Download size={18} />
            </span>
            <span>Install App (PWA)</span>
          </button>
        )}

        {authEnabled && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
            }}
            {...stylex.props(styles.menuRowBtn)}
          >
            <span {...stylex.props(styles.menuIconBadge)}>
              <LogOut size={18} />
            </span>
            <span>Log Out</span>
          </button>
        )}
      </BottomSheet>

      <PostComposerModal isOpen={composerOpen} onClose={() => setComposerOpen(false)} />
    </>
  );
}
