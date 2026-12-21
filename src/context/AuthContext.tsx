import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { ArchiveManifest, PublicSections } from '../types/archive';
import { resetUserPostsCache } from '../hooks/useUserPosts';

const DEFAULT_PUBLIC_SECTIONS: PublicSections = {
  posts: true,
  photos: false,
  videos: false,
  stories: false,
  groups: false,
  pages: false,
  events: false,
  memories: false,
};

interface AuthContextValue {
  authenticated: boolean;
  isAdmin: boolean;
  authEnabled: boolean;
  checking: boolean;
  manifest: ArchiveManifest | null;
  manifestError: string | null;
  publicSections: PublicSections;
  hiddenPostIds: string[];
  followerCount: number;
  isFollowing: boolean;
  followLoading: boolean;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  toggleFollow: () => Promise<{ ok: boolean; isFollowing?: boolean; error?: string }>;
  updateSectionVisibility: (patch: Partial<PublicSections>) => Promise<boolean>;
  togglePostHidden: (postId: string, mediaUris?: string[]) => Promise<boolean | null>;
  refreshPublicConfig: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [checking, setChecking] = useState(true);
  const [manifest, setManifest] = useState<ArchiveManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [publicSections, setPublicSections] = useState<PublicSections>(DEFAULT_PUBLIC_SECTIONS);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const loadManifest = useCallback(async () => {
    try {
      const res = await fetch('/api/data/manifest.json', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(
          res.status === 404
            ? 'Archive data not preprocessed yet. Run `npm run preprocess` first.'
            : `Failed to load archive manifest (${res.status})`
        );
      }
      const data: ArchiveManifest = await res.json();
      setManifest(data);
      setManifestError(null);
    } catch (err) {
      setManifestError(err instanceof Error ? err.message : 'Failed to load archive data');
    }
  }, []);

  const refreshPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.sections) {
        setPublicSections({ ...DEFAULT_PUBLIC_SECTIONS, ...data.sections });
      }
      if (typeof data.followerCount === 'number') setFollowerCount(data.followerCount);
      if (typeof data.isFollowing === 'boolean') setIsFollowing(data.isFollowing);
    } catch {
      // ignore network error
    }
  }, []);

  const loadVisibilityAdmin = useCallback(async () => {
    try {
      const res = await fetch('/api/visibility', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.sections) {
        setPublicSections({ ...DEFAULT_PUBLIC_SECTIONS, ...data.sections });
      }
      if (Array.isArray(data.hiddenPostIds)) {
        setHiddenPostIds(data.hiddenPostIds);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await res.json();
        const isAuth = Boolean(data.authenticated);
        setAuthenticated(isAuth);
        setAuthEnabled(Boolean(data.authEnabled));
        await Promise.all([
          loadManifest(),
          refreshPublicConfig(),
          isAuth ? loadVisibilityAdmin() : Promise.resolve(),
        ]);
      } catch {
        setAuthenticated(false);
        await Promise.all([loadManifest(), refreshPublicConfig()]);
      } finally {
        setChecking(false);
      }
    })();
  }, [loadManifest, refreshPublicConfig, loadVisibilityAdmin]);

  const login = async (password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Invalid password' };
      }
      setAuthenticated(true);
      resetUserPostsCache();
      await Promise.all([loadManifest(), refreshPublicConfig(), loadVisibilityAdmin()]);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setHiddenPostIds([]);
    resetUserPostsCache();
    await Promise.all([loadManifest(), refreshPublicConfig()]);
  };

  const toggleFollow = async () => {
    if (followLoading) return { ok: false };
    setFollowLoading(true);
    try {
      const res = await fetch('/api/follow', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not update follow status' };
      }
      if (typeof data.count === 'number') setFollowerCount(data.count);
      if (typeof data.isFollowing === 'boolean') setIsFollowing(data.isFollowing);
      return { ok: true, isFollowing: Boolean(data.isFollowing) };
    } catch {
      return { ok: false, error: 'Network error' };
    } finally {
      setFollowLoading(false);
    }
  };

  const updateSectionVisibility = async (patch: Partial<PublicSections>) => {
    try {
      const res = await fetch('/api/visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections: patch }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data.sections) {
        setPublicSections({ ...DEFAULT_PUBLIC_SECTIONS, ...data.sections });
      }
      if (Array.isArray(data.hiddenPostIds)) {
        setHiddenPostIds(data.hiddenPostIds);
      }
      return true;
    } catch {
      return false;
    }
  };

  const togglePostHidden = async (postId: string, mediaUris?: string[]) => {
    try {
      const nextHidden = !hiddenPostIds.includes(postId);
      const res = await fetch('/api/visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          togglePostId: postId,
          hidden: nextHidden,
          mediaUris: mediaUris || [],
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (Array.isArray(data.hiddenPostIds)) {
        setHiddenPostIds(data.hiddenPostIds);
      }
      return nextHidden;
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        isAdmin: authenticated,
        authEnabled,
        checking,
        manifest,
        manifestError,
        publicSections,
        hiddenPostIds,
        followerCount,
        isFollowing,
        followLoading,
        login,
        logout,
        toggleFollow,
        updateSectionVisibility,
        togglePostHidden,
        refreshPublicConfig,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
