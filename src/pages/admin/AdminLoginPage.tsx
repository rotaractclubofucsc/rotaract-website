import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!isSupabaseConfigured) {
        // Demo bypass mode when keys aren't added to .env yet
        localStorage.setItem('rotaract_admin_session', JSON.stringify({
          user: { email: email || 'admin@rotaractucsc.com', role: 'Executive Admin' },
          mode: 'demo'
        }));
        navigate('/admin');
        return;
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) throw authError;

      if (data.session) {
        localStorage.setItem('rotaract_admin_session', JSON.stringify({
          user: data.user,
          mode: 'live'
        }));
        navigate('/admin');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    localStorage.setItem('rotaract_admin_session', JSON.stringify({
      user: { email: 'director@rotaractucsc.com', role: 'Editorial Admin (Demo)' },
      mode: 'demo'
    }));
    navigate('/admin');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0A0606] px-6 py-12 text-white selection:bg-[#C5A047] selection:text-black">
      {/* Background Ambience */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/4 h-[35rem] w-[35rem] rounded-full bg-[#0A2472]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-1/4 h-[35rem] w-[35rem] rounded-full bg-[#C5A047]/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Card */}
        <div className="overflow-hidden rounded-4xl border border-[#C5A047]/30 bg-[#120E15]/90 p-8 shadow-2xl backdrop-blur-2xl sm:p-10">
          {/* Logo & Header */}
          <div className="text-center">
            <img
              src="/Logo-White-1.png"
              alt="Rotaract Club of UCSC"
              className="mx-auto h-16 w-auto object-contain brightness-0 invert"
            />
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#C5A047]/40 bg-[#C5A047]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A047]">
              <ShieldCheck className="h-3.5 w-3.5" /> Management Portal
            </div>
            <h1 className="mt-4 font-cormorant text-3xl font-light uppercase tracking-wider text-white">
              Executive Console
            </h1>
            <p className="mt-1 text-xs text-white/60">
              Sign in to manage blogs, projects, leadership, and media.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-6 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@rotaractucsc.com"
                  className="w-full rounded-2xl border border-white/15 bg-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#C5A047] focus:bg-white/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-white/15 bg-white/5 py-3 pl-11 pr-11 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#C5A047] focus:bg-white/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] py-3.5 text-xs font-bold uppercase tracking-wider text-black transition-all hover:bg-transparent hover:text-[#C5A047] disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In to Console'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo Mode / Shortcut */}
          <div className="mt-6 border-t border-white/10 pt-6">
            <div className="flex items-center justify-between text-xs text-white/50">
              <span>Testing without keys?</span>
              <button
                type="button"
                onClick={handleDemoAccess}
                className="inline-flex items-center gap-1 font-semibold text-[#C5A047] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" /> Launch Demo Mode
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-white/40">
          Authorized personnel only • Rotaract Club of UCSC
        </p>
      </div>
    </div>
  );
}
