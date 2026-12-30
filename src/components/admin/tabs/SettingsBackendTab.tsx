import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Loader2,
  RefreshCw,
  Save,
  UploadCloud,
  XCircle
} from 'lucide-react';
import {
  exportFullSiteBackup,
  seedAllDefaultsToSupabase,
  type SeedTableReport
} from '../../../lib/cmsSeed';
import type { SiteSettings } from '../../../lib/siteContentData';
import {
  checkSupabaseHealth,
  isSupabaseConfigured,
  type BackendHealth
} from '../../../lib/supabase';
import { INPUT_CLASS, LABEL_CLASS } from '../AdminUI';

interface SettingsBackendTabProps {
  settings: SiteSettings;
  onSaveContact: (next: SiteSettings) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onNotify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SettingsBackendTab({
  settings,
  onSaveContact,
  onRefreshAll,
  onNotify
}: SettingsBackendTabProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [checking, setChecking] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedReports, setSeedReports] = useState<SeedTableReport[] | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const runHealth = async () => {
    setChecking(true);
    try {
      const h = await checkSupabaseHealth();
      setHealth(h);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void runHealth();
  }, []);

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveContact(form);
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (!isSupabaseConfigured) {
      onNotify('info', 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env first.');
      return;
    }
    if (
      !confirm(
        'Seed all default website content (articles, projects, albums, photos, videos, leadership, events, testimonials, collaborators, avenues, settings) to Supabase?'
      )
    ) {
      return;
    }
    setSeeding(true);
    setSeedReports(null);
    try {
      const reports = await seedAllDefaultsToSupabase();
      setSeedReports(reports);
      const failures = reports.filter((r) => !r.ok);
      if (failures.length === 0) {
        onNotify('success', 'All default content seeded to Supabase successfully!');
      } else {
        onNotify('error', `${failures.length} table(s) failed to seed. Check table report below.`);
      }
      await runHealth();
      await onRefreshAll();
    } finally {
      setSeeding(false);
    }
  };

  const handleExport = async () => {
    const backup = await exportFullSiteBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rotaract-ucsc-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Full JSON site backup downloaded.');
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
          Site Settings &amp; Backend Control
        </h2>
        <p className="mt-1 text-xs text-white/50">
          Update global club contact details, social links, inspect live Supabase tables, seed defaults, and export backups.
        </p>
      </div>

      {/* Contact & Socials Form */}
      <form onSubmit={submitContact} className="space-y-6 rounded-3xl border border-white/10 bg-[#120E15] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
            Club Contact &amp; Social Links (Footer &amp; Contact Page)
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Official Email</label>
            <input
              type="email"
              value={form.clubEmail}
              onChange={(e) => setForm({ ...form, clubEmail: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Phone Number</label>
            <input
              value={form.clubPhone}
              onChange={(e) => setForm({ ...form, clubPhone: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Club Address</label>
            <input
              value={form.clubAddress}
              onChange={(e) => setForm({ ...form, clubAddress: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Charter Tenure Label</label>
            <input
              value={form.tenureLabel}
              onChange={(e) => setForm({ ...form, tenureLabel: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Google Maps Link</label>
          <input
            value={form.mapsUrl}
            onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {form.socials.map((soc, idx) => (
            <div key={soc.id} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                {soc.name}
              </p>
              <input
                value={soc.handle}
                placeholder="Handle"
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    socials: prev.socials.map((s, i) =>
                      i === idx ? { ...s, handle: e.target.value } : s
                    )
                  }))
                }
                className={INPUT_CLASS}
              />
              <input
                value={soc.href}
                placeholder="https://..."
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    socials: prev.socials.map((s, i) =>
                      i === idx ? { ...s, href: e.target.value } : s
                    )
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#C5A047] px-6 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Contact & Socials'}
          </button>
        </div>
      </form>

      {/* Backend Health & Seeding */}
      <div className="space-y-6 rounded-3xl border border-[#C5A047]/30 bg-[#120E15] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-[#C5A047]" />
            <div>
              <h3 className="text-sm font-semibold text-white">Supabase Backend Health &amp; Sync</h3>
              <p className="text-[11px] text-white/55">
                {health?.configured
                  ? health.authenticated
                    ? `Signed in as ${health.userEmail} · Checked at ${health.checkedAt}`
                    : `Connected (unauthenticated) · Checked at ${health.checkedAt}`
                  : 'Running in Local Demo Mode (.env keys not detected)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runHealth()}
              disabled={checking}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[11px] font-semibold text-white/80 hover:border-[#C5A047] hover:text-[#E4CC7F]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} /> Check Tables
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[11px] font-semibold text-white/80 hover:border-[#C5A047] hover:text-[#E4CC7F]"
            >
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </button>
            <button
              type="button"
              onClick={() => void handleSeed()}
              disabled={seeding || !isSupabaseConfigured}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A047] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F] disabled:opacity-45"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" />
              )}
              Seed Defaults to DB
            </button>
          </div>
        </div>

        {/* Table Status Grid */}
        {health && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {health.tables.map((t) => (
              <div
                key={t.table}
                className={`rounded-2xl border p-3.5 text-xs ${
                  t.ok
                    ? 'border-emerald-500/25 bg-emerald-500/[0.05]'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-white/85">{t.table}</span>
                  {t.ok ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {t.count}
                    </span>
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-amber-400" />
                  )}
                </div>
                {!t.ok && t.error && (
                  <p className="mt-1 truncate text-[10px] text-white/40" title={t.error}>
                    {t.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Seed Report */}
        {seedReports && (
          <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
              Seed Sync Report
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2 text-[11px]">
              {seedReports.map((r) => (
                <div key={r.table} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5">
                  <span className="font-mono text-white/80">{r.table}</span>
                  <span className={r.ok ? 'text-emerald-300' : 'text-red-400'}>
                    {r.ok ? `✓ ${r.count} rows` : `✗ ${r.error}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Setup Guide */}
        <div className="rounded-2xl border border-white/10 bg-black/30 p-5 text-xs text-white/75">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A047]">
            Setup Guide (3 Steps)
          </p>
          <ol className="mt-3 space-y-2 leading-relaxed">
            <li>
              <strong className="text-white">1.</strong> Run the complete idempotent{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E4CC7F]">
                supabase-schema.sql
              </code>{' '}
              inside Supabase Dashboard → <strong>SQL Editor</strong>.
            </li>
            <li>
              <strong className="text-white">2.</strong> Add{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E4CC7F]">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E4CC7F]">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              to <code className="rounded bg-white/10 px-1.5 py-0.5">.env</code> (and Vercel
              Environment Variables).
            </li>
            <li>
              <strong className="text-white">3.</strong> Create an Admin user under Supabase →{' '}
              <strong>Authentication → Users</strong>, sign in here, and click{' '}
              <strong>Seed Defaults to DB</strong> once to populate all 11 content tables.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
