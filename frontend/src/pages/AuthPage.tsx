import React, { useState } from 'react';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loginUser, registerUser } from '../api/auth';
import { ApiError } from '../api/client';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserRole } from '../types';
import { getPendingPreferences, getUserPreferences } from '../utils/storage';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginSuccess } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasPendingPrefs = Boolean(getPendingPreferences());
  const redirectParam = searchParams.get('redirect');

  const resolveDestination = (userId: number) => {
    if (redirectParam && redirectParam.startsWith('/')) {
      return redirectParam;
    }
    const existingPrefs = getUserPreferences(userId);
    return existingPrefs ? '/discover' : '/onboarding';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const auth =
        mode === 'register'
          ? await registerUser({ name: name.trim(), email: email.trim(), password, role })
          : await loginUser({ email: email.trim(), password });

      loginSuccess(auth);
      showToast(
        mode === 'register'
          ? `Welcome to StagePass, ${auth.user.name}!`
          : `Signed in as ${auth.user.name}`,
      );
      navigate(resolveDestination(auth.user.id), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchQuery = redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : '';

  return (
    <ArchitecturalShell rightTelemetry={mode === 'login' ? 'AUTH // SIGN IN' : 'AUTH // REGISTER'}>
      <Navbar />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Context Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33] px-3 py-1 rounded-full border border-[#D4FF33]/35 bg-[#D4FF33]/10">
            <Sparkles className="w-3.5 h-3.5" />
            {hasPendingPrefs ? 'QUIZ PREFERENCES SAVED' : 'SECURE PASS WALLET'}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">
            {mode === 'login' ? 'WELCOME BACK TO THE ARENA.' : 'UNLOCK YOUR PERSONAL BOX OFFICE.'}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
            {hasPendingPrefs
              ? 'Your taste preferences are ready. Sign in or create an account to unlock your Top 6 recommended events and live stadium seat map.'
              : 'Sign in to view upcoming events, bookmark your favourites, pick exact seats, and manage your passes.'}
          </p>
        </div>

        {/* Right Glassmorphic Auth Card */}
        <div className="lg:col-span-7 flex justify-center lg:justify-end">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-3xl p-7 sm:p-8 border border-white/15 glass-card space-y-5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33]">
                  {mode === 'login' ? '01 // CREDENTIALS' : '01 // NEW ACCOUNT'}
                </span>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
              </div>
              <div className="flex gap-1 p-1 rounded-full border border-white/10 bg-black/40 font-mono-tech text-[10px]">
                <Link
                  to={`/login${switchQuery}`}
                  className={`px-3 py-1 rounded-full transition ${
                    mode === 'login' ? 'bg-[#D4FF33] text-black font-bold' : 'text-zinc-400'
                  }`}
                >
                  LOGIN
                </Link>
                <Link
                  to={`/register${switchQuery}`}
                  className={`px-3 py-1 rounded-full transition ${
                    mode === 'register' ? 'bg-[#D4FF33] text-black font-bold' : 'text-zinc-400'
                  }`}
                >
                  REGISTER
                </Link>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl px-4 py-3 border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-medium"
              >
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5"
                >
                  FULL NAME
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5"
              >
                EMAIL ADDRESS
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                  className="w-full px-4 py-3 pr-11 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-1.5">
                  ACCOUNT TYPE
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    className={`py-2.5 px-3 rounded-xl border font-mono-tech text-xs transition ${
                      role === 'user'
                        ? 'border-[#D4FF33] bg-[#D4FF33]/10 text-[#D4FF33] font-bold'
                        : 'border-white/15 bg-black/40 text-zinc-400'
                    }`}
                  >
                    ATTENDEE
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`py-2.5 px-3 rounded-xl border font-mono-tech text-xs transition ${
                      role === 'admin'
                        ? 'border-[#D4FF33] bg-[#D4FF33]/10 text-[#D4FF33] font-bold'
                        : 'border-white/15 bg-black/40 text-zinc-400'
                    }`}
                  >
                    EVENT ADMIN
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#D4FF33] hover:bg-[#c5f022] disabled:opacity-60 text-black font-mono-tech text-xs font-bold tracking-[0.16em] uppercase py-3.5 shadow-[0_0_30px_rgba(212,255,51,0.22)] transition cursor-pointer"
            >
              {submitting
                ? 'AUTHENTICATING...'
                : mode === 'login'
                ? 'SIGN IN & CONTINUE →'
                : 'CREATE ACCOUNT →'}
            </button>
          </form>
        </div>
      </main>
    </ArchitecturalShell>
  );
};
