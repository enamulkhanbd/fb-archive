import { useState, FormEvent } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginGate() {
  const { login } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setSubmitting(true);
    setError(null);
    const res = await login(password);
    if (!res.ok) {
      setError(res.error || 'Incorrect password');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-fb-gray dark:bg-fb-dm-bg flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        {/* Brand Side */}
        <div className="text-center md:text-left space-y-3">
          <div className="text-5xl font-bold text-fb-blue tracking-tight">facebook</div>
          <p className="text-xl text-fb-text dark:text-fb-dm-text leading-snug">
            Your personal, private Facebook archive — preserved forever.
          </p>
          <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
            Protected by password authentication and private Cloudflare R2 storage.
          </p>
        </div>

        {/* Login Card */}
        <div className="fb-card p-6 space-y-4 max-w-md w-full mx-auto">
          <div className="flex items-center gap-2 text-fb-text dark:text-fb-dm-text font-semibold text-lg">
            <Lock className="w-5 h-5 text-fb-blue" />
            <span>Unlock Archive</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter archive password"
                autoFocus
                className="w-full px-4 py-3 pr-11 rounded-lg border border-fb-gray-dark dark:border-fb-dm-border bg-white dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text placeholder-fb-text-light dark:placeholder-fb-dm-text-light focus:outline-none focus:ring-2 focus:ring-fb-blue"
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-fb-text-light dark:text-fb-dm-text-light hover:text-fb-text"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {error && (
              <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !password.trim()}
              className="w-full py-3 rounded-lg bg-fb-blue hover:bg-fb-blue-hover text-white font-bold text-base transition-colors disabled:opacity-50"
            >
              {submitting ? 'Unlocking...' : 'Log In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
