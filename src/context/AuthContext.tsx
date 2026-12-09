import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { ArchiveManifest } from '../types/archive';

interface AuthContextValue {
  authenticated: boolean;
  authEnabled: boolean;
  checking: boolean;
  manifest: ArchiveManifest | null;
  manifestError: string | null;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [checking, setChecking] = useState(true);
  const [manifest, setManifest] = useState<ArchiveManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);

  const loadManifest = useCallback(async () => {
    try {
      const res = await fetch('/api/data/manifest.json');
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

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setAuthEnabled(Boolean(data.authEnabled));
        if (data.authenticated) {
          await loadManifest();
        }
      } catch {
        setAuthenticated(false);
      } finally {
        setChecking(false);
      }
    })();
  }, [loadManifest]);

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
      await loadManifest();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setManifest(null);
  };

  return (
    <AuthContext.Provider
      value={{ authenticated, authEnabled, checking, manifest, manifestError, login, logout }}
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
