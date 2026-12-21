import { Component, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import './index.css';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import LoginGate from './components/LoginGate';
import TopNav from './components/layout/TopNav';
import LeftSidebar from './components/layout/LeftSidebar';
import RightSidebar from './components/layout/RightSidebar';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';
import FriendsPage from './pages/FriendsPage';
import PhotosPage from './pages/PhotosPage';
import WatchPage from './pages/WatchPage';
import StoriesPage from './pages/StoriesPage';
import MessengerPage from './pages/MessengerPage';
import MemoriesPage from './pages/MemoriesPage';
import PagesPage from './pages/PagesPage';
import EventsPage from './pages/EventsPage';
import SavedPage from './pages/SavedPage';
import ActivityLogPage from './pages/ActivityLogPage';
import SearchPage from './pages/SearchPage';

const styles = stylex.create({
  loadingScreen: {
    minHeight: '100dvh',
    backgroundColor: colorVars['--color-background-body'],
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
  },
  appRoot: {
    minHeight: '100dvh',
    backgroundColor: colorVars['--color-background-body'],
    color: colorVars['--color-text-primary'],
  },
  errorWrap: {
    maxWidth: '768px',
    marginInline: 'auto',
    marginTop: '16px',
    paddingInline: '16px',
  },
  fullBleedMain: {
    width: '100%',
    paddingBottom: {
      default: 'calc(68px + env(safe-area-inset-bottom))',
      '@media (min-width: 768px)': '24px',
    },
  },
  shellContainer: {
    maxWidth: '1440px',
    marginInline: 'auto',
    paddingInline: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    paddingTop: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    paddingBottom: {
      default: 'calc(64px + env(safe-area-inset-bottom))',
      '@media (min-width: 768px)': '24px',
    },
    display: 'flex',
    gap: {
      default: '0px',
      '@media (min-width: 768px)': '20px',
    },
  },
  mainCol: {
    flex: 1,
    minWidth: 0,
  },
});

class RouteErrorBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div {...stylex.props(styles.errorWrap)}>
          <Banner status="error" title={`Could not render this page: ${this.state.message}`} />
          <div style={{ marginTop: '12px' }}>
            <Button
              label="Reload page"
              variant="primary"
              onClick={() => window.location.reload()}
            />
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { authenticated, checking, manifestError } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div {...stylex.props(styles.loadingScreen)}>
        <Spinner size="xl" label="Loading Facebook Archive..." />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginGate />;
  }

  const isHome = location.pathname === '/';
  const isFullBleedTop =
    location.pathname.startsWith('/profile') ||
    (location.pathname.startsWith('/groups/') && location.pathname !== '/groups');
  const isSplitApp =
    location.pathname === '/groups' || location.pathname.startsWith('/messenger');

  return (
    <div {...stylex.props(styles.appRoot)}>
      <TopNav />

      {manifestError && (
        <div {...stylex.props(styles.errorWrap)}>
          <Banner status="error" title={manifestError} />
        </div>
      )}

      {isFullBleedTop ? (
        <main {...stylex.props(styles.fullBleedMain)}>
          <RouteErrorBoundary resetKey={location.pathname}>
            <Routes>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/groups/:slug" element={<GroupDetailPage />} />
            </Routes>
          </RouteErrorBoundary>
        </main>
      ) : (
        <div {...stylex.props(styles.shellContainer)}>
          {!isSplitApp && <LeftSidebar />}

          <main {...stylex.props(styles.mainCol)}>
            <RouteErrorBoundary resetKey={location.pathname}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/groups" element={<GroupsPage />} />
                <Route path="/friends" element={<FriendsPage />} />
                <Route path="/photos" element={<PhotosPage />} />
                <Route path="/watch" element={<WatchPage />} />
                <Route path="/stories" element={<StoriesPage />} />
                <Route path="/messenger" element={<MessengerPage />} />
                <Route path="/messenger/:threadId" element={<MessengerPage />} />
                <Route path="/memories" element={<MemoriesPage />} />
                <Route path="/pages" element={<PagesPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/saved" element={<SavedPage />} />
                <Route path="/activity" element={<ActivityLogPage />} />
                <Route path="/search" element={<SearchPage />} />
              </Routes>
            </RouteErrorBoundary>
          </main>

          {isHome && <RightSidebar />}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
