import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import './index.css';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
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

function AppShell() {
  const { authenticated, checking, manifestError } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="min-h-screen bg-fb-gray dark:bg-fb-dm-bg flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-full border-4 border-fb-blue/30 border-t-fb-blue animate-spin" />
        <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
          Loading Facebook Archive...
        </p>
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
    <div className="min-h-screen bg-fb-gray dark:bg-fb-dm-bg text-fb-text dark:text-fb-dm-text">
      <TopNav />

      {manifestError && (
        <div className="max-w-3xl mx-auto mt-4 px-4">
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg p-4 text-sm text-red-700 dark:text-red-300">
            {manifestError}
          </div>
        </div>
      )}

      {isFullBleedTop ? (
        <main className="w-full pb-16 md:pb-6">
          <Routes>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/groups/:slug" element={<GroupDetailPage />} />
          </Routes>
        </main>
      ) : (
        <div className="max-w-[1440px] mx-auto px-3 md:px-4 pt-4 pb-16 md:pb-6 flex gap-5">
          {!isSplitApp && <LeftSidebar />}

          <main className="flex-1 min-w-0">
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
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
