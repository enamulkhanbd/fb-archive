import { useState, useRef, useEffect, FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Tv,
  Users,
  UserCheck,
  Flag,
  Search,
  MessageCircle,
  Bell,
  Moon,
  Sun,
  LogOut,
  Clock,
  Bookmark,
  Calendar,
  Image as ImageIcon,
  Activity,
  ChevronDown,
  Download,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useArchiveData } from '../../hooks/useArchiveData';
import { ArchiveNotification } from '../../types/archive';
import { formatRelativeTime } from '../../utils/format';
import Avatar from '../Avatar';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function TopNav() {
  const { manifest, authEnabled, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'none' | 'notifications' | 'profile'>('none');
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
    openMenu === 'notifications' ? 'activity/notifications.json' : null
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
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/watch', label: 'Video', icon: Tv },
    { to: '/groups', label: 'Groups', icon: Users },
    { to: '/friends', label: 'Friends', icon: UserCheck },
    { to: '/pages', label: 'Pages', icon: Flag },
  ];

  const userName = manifest?.profile.name || 'Enamul Khan';
  const userAvatar = manifest?.profile.avatar || '';

  return (
    <>
      <header className="sticky top-0 z-50 h-14 bg-white dark:bg-fb-dm-card shadow-fb-nav border-b border-black/5 dark:border-fb-dm-border px-3 md:px-4">
        <div className="h-full max-w-[1440px] mx-auto flex items-center justify-between gap-2">
          {/* Left: Facebook Logo + Search */}
          <div className="flex items-center gap-2.5 flex-1 md:flex-none md:w-72">
            <Link
              to="/"
              aria-label="Home"
              className="w-10 h-10 rounded-full bg-fb-blue text-white font-extrabold text-3xl leading-none flex items-end justify-center overflow-hidden shrink-0 select-none"
            >
              <span className="-mb-1">f</span>
            </Link>

            <form onSubmit={handleSearch} className="relative flex-1 max-w-[240px]">
              <Search className="w-4 h-4 text-fb-text-light dark:text-fb-dm-text-light absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search Archive"
                className="w-full h-10 pl-9 pr-3 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm text-fb-text dark:text-fb-dm-text placeholder-fb-text-light dark:placeholder-fb-dm-text-light focus:outline-none focus:ring-2 focus:ring-fb-blue"
              />
            </form>
          </div>

          {/* Center: Present-Day Facebook Icon Tabs */}
          <nav className="hidden md:flex items-center justify-center h-full flex-1 max-w-xl gap-1">
            {centerTabs.map(tab => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  title={tab.label}
                  className={({ isActive }) =>
                    `relative flex-1 h-full flex items-center justify-center transition-colors ${
                      isActive ? 'text-fb-blue' : 'fb-muted'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-full h-11 rounded-lg flex items-center justify-center transition-colors ${
                          isActive
                            ? ''
                            : 'hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                        }`}
                      >
                        <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 2} />
                      </span>
                      {isActive && (
                        <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-fb-blue rounded-t-full" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Messenger, Notifications, Profile Menu */}
          <div ref={menuRef} className="flex items-center justify-end gap-2 md:w-72 relative">
            <Link
              to="/messenger"
              title="Messenger"
              className="fb-icon-btn"
            >
              <MessageCircle className="w-5 h-5" />
            </Link>

            <button
              onClick={() => setOpenMenu(m => (m === 'notifications' ? 'none' : 'notifications'))}
              title="Notifications"
              className={`fb-icon-btn relative ${
                openMenu === 'notifications' ? '!bg-fb-light !text-fb-blue dark:!bg-fb-blue/20' : ''
              }`}
            >
              <Bell className="w-5 h-5" />
            </button>

            <button
              onClick={() => setOpenMenu(m => (m === 'profile' ? 'none' : 'profile'))}
              title="Account"
              className="relative flex items-center"
            >
              <Avatar src={userAvatar} name={userName} size="md" />
              <span className="w-4 h-4 rounded-full bg-fb-gray-hover dark:bg-fb-dm-hover border-2 border-white dark:border-fb-dm-card flex items-center justify-center absolute -bottom-0.5 -right-0.5">
                <ChevronDown className="w-2.5 h-2.5 text-fb-text dark:text-fb-dm-text" />
              </span>
            </button>

            {/* Notifications Popover */}
            {openMenu === 'notifications' && (
              <div className="absolute right-0 top-12 w-[calc(100vw-1.5rem)] sm:w-96 max-h-[75vh] overflow-y-auto fb-card shadow-fb-popover p-3 z-50">
                <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-fb-gray-hover dark:border-fb-dm-border">
                  <h3 className="font-bold text-lg text-fb-text dark:text-fb-dm-text">
                    Notifications
                  </h3>
                  <Link
                    to="/activity"
                    onClick={() => setOpenMenu('none')}
                    className="text-xs font-semibold text-fb-blue hover:underline"
                  >
                    Activity Log
                  </Link>
                </div>
                {!notifications ? (
                  <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light p-4 text-center">
                    Loading notifications...
                  </p>
                ) : notifications.length === 0 ? (
                  <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light p-4 text-center">
                    No notifications found.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {notifications.slice(0, 25).map(n => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover transition-colors"
                      >
                        <p className="text-sm text-fb-text dark:text-fb-dm-text leading-snug">
                          {n.text}
                        </p>
                        <p className="text-xs text-fb-blue font-medium mt-1">
                          {formatRelativeTime(n.timestamp)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Profile Popover */}
            {openMenu === 'profile' && (
              <div className="absolute right-0 top-12 w-[calc(100vw-1.5rem)] sm:w-80 fb-card shadow-fb-popover p-3 z-50 space-y-2">
                <Link
                  to="/profile"
                  onClick={() => setOpenMenu('none')}
                  className="flex items-center gap-3 p-2.5 rounded-lg shadow-sm border border-black/5 dark:border-white/5 hover:bg-fb-gray dark:hover:bg-fb-dm-hover transition-colors"
                >
                  <Avatar src={userAvatar} name={userName} size="md" />
                  <div className="min-w-0">
                    <p className="font-bold text-fb-text dark:text-fb-dm-text truncate">{userName}</p>
                    <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
                      See your profile
                    </p>
                  </div>
                </Link>

                <div className="pt-1 space-y-1">
                  <button
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover text-sm font-medium text-fb-text dark:text-fb-dm-text transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-fb-gray-hover dark:bg-fb-dm-hover flex items-center justify-center">
                        {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                      </span>
                      <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-fb-gray-hover dark:bg-fb-dm-border">
                      {theme === 'dark' ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {installPrompt && (
                    <button
                      onClick={handleInstallPwa}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-fb-light dark:bg-fb-blue/20 text-fb-blue text-sm font-semibold transition-colors hover:opacity-90"
                    >
                      <span className="w-9 h-9 rounded-full bg-fb-blue text-white flex items-center justify-center">
                        <Download className="w-5 h-5" />
                      </span>
                      <span>Install App (PWA)</span>
                    </button>
                  )}

                  {/* Quick links for mobile convenience */}
                  <div className="md:hidden border-t border-fb-gray-hover dark:border-fb-dm-border pt-1 space-y-0.5">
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
                          className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover text-sm font-medium text-fb-text dark:text-fb-dm-text"
                        >
                          <Icon className="w-4 h-4 text-fb-blue" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  {authEnabled && (
                    <button
                      onClick={() => {
                        setOpenMenu('none');
                        logout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-fb-gray dark:hover:bg-fb-dm-hover text-sm font-medium text-fb-text dark:text-fb-dm-text transition-colors"
                    >
                      <span className="w-9 h-9 rounded-full bg-fb-gray-hover dark:bg-fb-dm-hover flex items-center justify-center">
                        <LogOut className="w-5 h-5" />
                      </span>
                      <span>Log Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav (with iOS safe-area inset) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-fb-dm-card/95 backdrop-blur-md border-t border-black/10 dark:border-fb-dm-border flex items-center justify-around px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {centerTabs.map(tab => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 py-1 text-[11px] font-medium ${
                  isActive
                    ? 'text-fb-blue'
                    : 'text-fb-text-light dark:text-fb-dm-text-light'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
