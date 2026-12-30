import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cloud, Loader2, LogOut, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';

export const AuthModal: React.FC = () => {
  const { authOpen, setAuthOpen, user, signOut } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        setAuthOpen(false);
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage('Account created! Check your email to confirm (or sign in if auto-confirm is on).');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {authOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setAuthOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl glass-strong p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
                  <Cloud className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[17px] font-semibold text-white">Rain Cloud Sync</h2>
                  <p className="text-[12px] text-white/50">Supabase Postgres + RLS</p>
                </div>
              </div>
              <button
                onClick={() => setAuthOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isSupabaseConfigured ? (
              <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4 text-[13px] leading-relaxed text-white/75">
                <p className="font-medium text-white mb-1.5">Running in Local Mode</p>
                <p className="text-white/60">
                  Your Watchlist, History, and Torrentio settings are saved locally in your browser.
                  To enable cloud sync across devices, add{' '}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px]">VITE_SUPABASE_URL</code>{' '}
                  and{' '}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px]">VITE_SUPABASE_ANON_KEY</code>{' '}
                  in <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px]">.env</code> and run{' '}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px]">supabase/schema.sql</code>.
                </p>
              </div>
            ) : user ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4">
                  <p className="text-[12px] text-white/50">Signed in as</p>
                  <p className="mt-1 text-[15px] font-medium text-white">{user.email}</p>
                  <p className="mt-2 text-[12px] text-emerald-400">
                    ● Cloud sync active for Watchlist, History & Settings
                  </p>
                </div>
                <button
                  onClick={async () => {
                    await signOut();
                    setAuthOpen(false);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-white/10 py-2.5 text-[14px] font-medium text-white hover:bg-white/20 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1">
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className={`rounded-full py-1.5 text-[13px] font-medium transition ${
                      mode === 'signin' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className={`rounded-full py-1.5 text-[13px] font-medium transition ${
                      mode === 'signup' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] text-white/55">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl bg-white/[0.06] border border-white/10 px-4 py-2.5 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-white/35"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-white/55">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-white/[0.06] border border-white/10 px-4 py-2.5 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-white/35"
                  />
                </div>

                {error && <p className="text-[13px] text-red-400">{error}</p>}
                {message && <p className="text-[13px] text-emerald-400">{message}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[14px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
