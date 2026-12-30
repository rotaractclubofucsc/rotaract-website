import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const [status, setStatus] = useState<'checking' | 'authed' | 'unauthed'>(() => {
    if (!isSupabaseConfigured) {
      return localStorage.getItem('rotaract_admin_session') ? 'authed' : 'unauthed';
    }
    return 'checking';
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        localStorage.setItem(
          'rotaract_admin_session',
          JSON.stringify({ user: data.session.user, mode: 'live' })
        );
        setStatus('authed');
      } else {
        localStorage.removeItem('rotaract_admin_session');
        setStatus('unauthed');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        localStorage.setItem(
          'rotaract_admin_session',
          JSON.stringify({ user: session.user, mode: 'live' })
        );
        setStatus('authed');
      } else {
        localStorage.removeItem('rotaract_admin_session');
        setStatus('unauthed');
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#080506] text-white">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#C5A047]/25 border-t-[#C5A047]" />
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#C5A047]">
          Verifying session...
        </p>
      </div>
    );
  }

  if (status === 'unauthed') {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
