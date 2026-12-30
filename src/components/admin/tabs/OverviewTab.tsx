import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Database,
  FolderHeart,
  Image as ImageIcon,
  Inbox,
  MailCheck,
  Plus,
  Sparkles,
  Users,
  Video
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../../../lib/supabase';

export type AdminTabId =
  | 'overview'
  | 'blogs'
  | 'projects'
  | 'gallery'
  | 'leadership'
  | 'events'
  | 'home'
  | 'audience'
  | 'settings';

interface OverviewTabProps {
  counts: {
    articles: number;
    projects: number;
    albums: number;
    photos: number;
    videos: number;
    leaders: number;
    events: number;
    subscribers: number;
    unreadInquiries: number;
    testimonials: number;
    collaborators: number;
  };
  onNavigate: (tab: AdminTabId) => void;
  onNewArticle: () => void;
}

export function OverviewTab({ counts, onNavigate, onNewArticle }: OverviewTabProps) {
  const stats = [
    {
      label: 'Blog Dispatches',
      value: counts.articles,
      icon: BookOpen,
      tab: 'blogs' as AdminTabId,
      note: 'Published & draft stories'
    },
    {
      label: 'Projects',
      value: counts.projects,
      icon: FolderHeart,
      tab: 'projects' as AdminTabId,
      note: 'Catalog & featured home'
    },
    {
      label: 'Albums & Photos',
      value: `${counts.albums} / ${counts.photos}`,
      icon: ImageIcon,
      tab: 'gallery' as AdminTabId,
      note: `${counts.videos} video highlights`
    },
    {
      label: 'Board & Directors',
      value: counts.leaders,
      icon: Users,
      tab: 'leadership' as AdminTabId,
      note: 'ExCom & Avenue leads'
    },
    {
      label: 'Upcoming Events',
      value: counts.events,
      icon: CalendarDays,
      tab: 'events' as AdminTabId,
      note: 'Timeline countdowns'
    },
    {
      label: 'Subscribers',
      value: counts.subscribers,
      icon: MailCheck,
      tab: 'audience' as AdminTabId,
      note: 'Gazette readers'
    },
    {
      label: 'Unread Inquiries',
      value: counts.unreadInquiries,
      icon: Inbox,
      tab: 'audience' as AdminTabId,
      note: 'Contact form inbox'
    },
    {
      label: 'Voices & Partners',
      value: `${counts.testimonials} / ${counts.collaborators}`,
      icon: Sparkles,
      tab: 'home' as AdminTabId,
      note: 'Testimonials & logos'
    }
  ];

  const liveRoutes = [
    { label: 'Homepage', to: '/' },
    { label: 'Projects Catalog', to: '/projects' },
    { label: 'Gallery Archive', to: '/gallery' },
    { label: 'Leadership Board', to: '/board' },
    { label: 'UCSC Blog Gazette', to: '/blog' },
    { label: 'Contact Page', to: '/contact' }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[#C5A047]">
            Command Center
          </p>
          <h2 className="mt-2 font-cormorant text-3xl font-light uppercase tracking-wider text-white sm:text-4xl">
            Website Overview
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Every dynamic section across the Rotaract Club of UCSC website is connected below.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewArticle}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          <Plus className="h-4 w-4" /> Write New Story
        </button>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tab, note }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(tab)}
            className="group rounded-3xl border border-white/10 bg-[#120E15] p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-[#C5A047]/45"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#C5A047]/25 bg-[#C5A047]/10 text-[#C5A047]">
                <Icon className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-white/25 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C5A047]" />
            </div>
            <p className="mt-5 font-cormorant text-3xl font-light text-white">{value}</p>
            <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C5A047]">
              {label}
            </p>
            <p className="mt-0.5 text-[11px] text-white/45">{note}</p>
          </button>
        ))}
      </div>

      {/* Bottom 2-column Quick Actions & Backend Status */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-white/10 bg-[#120E15] p-6 lg:col-span-7">
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#C5A047]">
            Quick Actions
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Manage Blog Stories', desc: 'Edit, publish & filter dispatches', tab: 'blogs' as AdminTabId, icon: BookOpen },
              { label: 'Add / Feature Project', desc: 'Syncs home, catalog & avenue pages', tab: 'projects' as AdminTabId, icon: FolderHeart },
              { label: 'Albums, Photos & Videos', desc: 'Bulk upload & YouTube highlights', tab: 'gallery' as AdminTabId, icon: Video },
              { label: 'Board & Directors', desc: 'Reorder, update LinkedIn & Email', tab: 'leadership' as AdminTabId, icon: Users },
              { label: 'Upcoming Events', desc: 'Update timeline & countdown dates', tab: 'events' as AdminTabId, icon: CalendarDays },
              { label: 'Stats, Voices & Avenues', desc: 'Counters, quotes, partners & copy', tab: 'home' as AdminTabId, icon: Sparkles }
            ].map(({ label, desc, tab, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(tab)}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-[#C5A047]/45 hover:bg-[#C5A047]/5"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A047]" />
                <div>
                  <p className="text-xs font-semibold text-white">{label}</p>
                  <p className="mt-0.5 text-[11px] text-white/50">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#C5A047]/25 bg-[#120E15] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
                  isSupabaseConfigured
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                <Database className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white">
                  {isSupabaseConfigured ? 'Supabase Cloud Active' : 'Local Demo Mode'}
                </p>
                <p className="text-[11px] text-white/50">
                  {isSupabaseConfigured
                    ? 'Changes sync live to your PostgreSQL backend.'
                    : 'Saved in browser localStorage. Add .env keys to go live.'}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                Live Public Routes
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {liveRoutes.map((route) => (
                  <Link
                    key={route.to}
                    to={route.to}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/75 transition hover:border-[#C5A047]/50 hover:text-[#E4CC7F]"
                  >
                    {route.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="w-full rounded-2xl border border-[#C5A047]/40 bg-[#C5A047]/10 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black"
          >
            Open Backend &amp; Seed Control
          </button>
        </div>
      </div>
    </div>
  );
}
