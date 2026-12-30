import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Inbox,
  Mail,
  MailCheck,
  Search,
  Trash2
} from 'lucide-react';
import type { ContactInquiry, NewsletterSubscriber } from '../../../lib/siteContentData';

interface AudienceTabProps {
  subscribers: NewsletterSubscriber[];
  inquiries: ContactInquiry[];
  onDeleteSubscriber: (id: string) => Promise<void>;
  onToggleInquiryRead: (id: string, nextRead: boolean) => Promise<void>;
  onDeleteInquiry: (id: string) => Promise<void>;
  onNotify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function AudienceTab({
  subscribers,
  inquiries,
  onDeleteSubscriber,
  onToggleInquiryRead,
  onDeleteInquiry,
  onNotify
}: AudienceTabProps) {
  const [subTab, setSubTab] = useState<'subscribers' | 'inquiries'>('subscribers');
  const [query, setQuery] = useState('');

  const unreadCount = inquiries.filter((m) => !m.isRead).length;

  const filteredSubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((s) => !q || s.email.toLowerCase().includes(q));
  }, [subscribers, query]);

  const copyEmails = async () => {
    const list = subscribers.map((s) => s.email).join(', ');
    if (!list) return;
    try {
      await navigator.clipboard.writeText(list);
      onNotify('success', `Copied ${subscribers.length} subscriber email(s) to clipboard.`);
    } catch {
      onNotify('error', 'Could not access clipboard.');
    }
  };

  const downloadCsv = () => {
    const rows = [
      'email,source,created_at',
      ...subscribers.map(
        (s) => `"${s.email.replace(/"/g, '""')}","${s.source}","${s.createdAt}"`
      )
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rotaract-ucsc-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
          Audience &amp; Inbox
        </h2>
        <p className="mt-1 text-xs text-white/50">
          Manage Blog Gazette newsletter subscribers and live contact inquiries stored in Supabase.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('subscribers')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition ${
            subTab === 'subscribers'
              ? 'bg-[#C5A047] text-black'
              : 'border border-white/10 bg-white/[0.03] text-white/65 hover:text-white'
          }`}
        >
          <MailCheck className="h-3.5 w-3.5" /> Subscribers ({subscribers.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('inquiries')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition ${
            subTab === 'inquiries'
              ? 'bg-[#C5A047] text-black'
              : 'border border-white/10 bg-white/[0.03] text-white/65 hover:text-white'
          }`}
        >
          <Inbox className="h-3.5 w-3.5" /> Inquiries ({inquiries.length}
          {unreadCount > 0 ? ` · ${unreadCount} new` : ''})
        </button>
      </div>

      {subTab === 'subscribers' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#120E15] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subscriber email..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-[#C5A047]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void copyEmails()}
                disabled={!subscribers.length}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[11px] font-semibold text-white/80 transition hover:border-[#C5A047] hover:text-[#E4CC7F] disabled:opacity-40"
              >
                <Copy className="h-3.5 w-3.5" /> Copy All
              </button>
              <button
                type="button"
                onClick={downloadCsv}
                disabled={!subscribers.length}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A047] px-3.5 py-2 text-[11px] font-bold text-black transition hover:bg-[#E4CC7F] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#120E15]">
            {filteredSubs.length === 0 ? (
              <p className="p-12 text-center text-xs text-white/45">
                No newsletter subscribers yet. Subscriptions from the Blog Gazette appear here automatically.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 font-mono text-[10px] uppercase tracking-wider text-white/50">
                    <tr>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Source</th>
                      <th className="px-5 py-3.5">Joined</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredSubs.map((s) => (
                      <tr key={s.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 font-medium text-white">{s.email}</td>
                        <td className="px-5 py-3.5 font-mono text-[10px] text-[#C5A047]">
                          {s.source}
                        </td>
                        <td className="px-5 py-3.5 text-white/50">
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void onDeleteSubscriber(s.id)}
                            className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                            title="Remove subscriber"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'inquiries' && (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center text-xs text-white/45">
              No inquiries in the database yet. Submissions saved to <code className="text-[#C5A047]">contact_messages</code> appear here live.
            </div>
          ) : (
            inquiries.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-3xl border p-6 transition ${
                  msg.isRead
                    ? 'border-white/10 bg-[#120E15]'
                    : 'border-[#C5A047]/45 bg-[#16121A]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-white">{msg.name}</h4>
                      {!msg.isRead && (
                        <span className="rounded-full bg-[#C5A047] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-black">
                          New
                        </span>
                      )}
                    </div>
                    <a
                      href={`mailto:${msg.email}`}
                      className="text-xs text-[#C5A047] hover:underline"
                    >
                      {msg.email}
                    </a>
                  </div>
                  <span className="font-mono text-[10px] text-white/40">
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ''}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-white/90">
                  Subject: {msg.subject}
                </p>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/70">
                  {msg.message}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-[11px] text-white/80 hover:border-[#C5A047] hover:text-[#E4CC7F]"
                  >
                    <Mail className="h-3.5 w-3.5" /> Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => void onToggleInquiryRead(msg.id, !msg.isRead)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-[11px] text-white/80 hover:border-[#C5A047] hover:text-[#E4CC7F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {msg.isRead ? 'Mark Unread' : 'Mark Read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteInquiry(msg.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 px-3 py-1.5 text-[11px] text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
