import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  Heart,
  Lock,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BLOG_CATEGORIES,
  sortArticlesLatest,
  type Article
} from '../../../lib/blogData';
import { getPlateForCategory, padPage } from '../../newspaper/newspaperTheme';

interface BlogsTabProps {
  articles: Article[];
  onNew: () => void;
  onEdit: (article: Article) => void;
  onToggleVisibility: (id: string) => void;
  onPromoteFrontPage?: (id: string) => void;
  onDelete: (id: string) => void;
}

type SortKey = 'edition' | 'popular' | 'likes' | 'saves';

export function BlogsTab({
  articles,
  onNew,
  onEdit,
  onToggleVisibility,
  onPromoteFrontPage,
  onDelete
}: BlogsTabProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All Stories');
  const [visFilter, setVisFilter] = useState<'all' | 'public' | 'private'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('edition');

  // Canonical Broadsheet ordering & Front-Page Top 3 ranking (mirrors BlogPage.tsx)
  const { pageNumberById, frontRankById, leadStory, stats } = useMemo(() => {
    const ordered = sortArticlesLatest(articles);
    const pageMap = new Map<string, number>();
    ordered.forEach((a, idx) => pageMap.set(a.id, idx + 1));

    const publicByPopular = [...articles]
      .filter((a) => a.visibility !== 'private')
      .sort((a, b) => (b.popular || 0) - (a.popular || 0));

    const rankMap = new Map<string, number>();
    publicByPopular.slice(0, 3).forEach((a, idx) => rankMap.set(a.id, idx + 1));

    const publicCount = articles.filter((a) => a.visibility !== 'private').length;
    const draftCount = articles.length - publicCount;
    const totalReads = articles.reduce((sum, a) => sum + (a.popular || 0), 0);
    const totalLikes = articles.reduce((sum, a) => sum + (a.likes || 0), 0);
    const totalSaves = articles.reduce((sum, a) => sum + (a.saves || 0), 0);

    return {
      pageNumberById: pageMap,
      frontRankById: rankMap,
      leadStory: publicByPopular[0] || null,
      stats: {
        total: articles.length,
        publicCount,
        draftCount,
        totalReads,
        totalLikes,
        totalSaves
      }
    };
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = articles.filter((a) => {
      const matchQ =
        !q ||
        `${a.title} ${a.subtitle || ''} ${a.author} ${a.category} ${a.tags.join(' ')}`
          .toLowerCase()
          .includes(q);
      const matchCat = category === 'All Stories' || a.category === category;
      const isPriv = a.visibility === 'private';
      const matchVis =
        visFilter === 'all' || (visFilter === 'private' ? isPriv : !isPriv);
      return matchQ && matchCat && matchVis;
    });

    if (sortBy === 'edition') return sortArticlesLatest(base);
    if (sortBy === 'popular') return [...base].sort((a, b) => (b.popular || 0) - (a.popular || 0));
    if (sortBy === 'likes') return [...base].sort((a, b) => (b.likes || 0) - (a.likes || 0));
    return [...base].sort((a, b) => (b.saves || 0) - (a.saves || 0));
  }, [articles, query, category, visFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Blog &amp; Gazette Stories
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Manage <em>The UCSC Blog</em> broadsheet — canonical edition pages, Top 3 Front-Page
            headlines, ink plates, captions &amp; drafts.
          </p>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          <Plus className="h-4 w-4" /> Write Story
        </button>
      </div>

      {/* Gazette Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#120E15] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
            Total Dispatches
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-cormorant text-3xl text-white">{stats.total}</span>
            <span className="font-mono text-[10px] text-emerald-300/80">
              {stats.publicCount} live
            </span>
            {stats.draftCount > 0 && (
              <span className="font-mono text-[10px] text-amber-300/80">
                · {stats.draftCount} draft
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#C5A047]/30 bg-[#16111B] p-4">
          <p className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E4CC7F]">
            <Flame className="h-3 w-3" /> Front-Page #1 Lead
          </p>
          <p className="mt-1.5 truncate text-sm font-medium text-white">
            {leadStory ? leadStory.title : 'No live lead yet'}
          </p>
          {leadStory && (
            <p className="mt-0.5 font-mono text-[10px] text-white/45">
              {(leadStory.popular || 0).toLocaleString()} reads · Page{' '}
              {padPage(pageNumberById.get(leadStory.id) || 1)}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#120E15] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
            Total Reads
          </p>
          <p className="mt-1.5 font-cormorant text-3xl text-white">
            {stats.totalReads.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#120E15] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
            Likes &amp; Clippings
          </p>
          <div className="mt-1.5 flex items-baseline gap-3 font-cormorant text-3xl text-white">
            <span className="inline-flex items-baseline gap-1.5">
              {stats.totalLikes.toLocaleString()}
              <Heart className="h-3.5 w-3.5 text-[#E88CAB]" />
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              {stats.totalSaves.toLocaleString()}
              <Bookmark className="h-3.5 w-3.5 text-[#EAE06A]" />
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#120E15] p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search headline, deck, author, tags..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#16111B] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
        >
          {BLOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={visFilter}
          onChange={(e) => setVisFilter(e.target.value as 'all' | 'public' | 'private')}
          className="rounded-xl border border-white/10 bg-[#16111B] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
        >
          <option value="all">All Visibility</option>
          <option value="public">Public Only</option>
          <option value="private">Private / Drafts</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="rounded-xl border border-white/10 bg-[#16111B] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
        >
          <option value="edition">Sort: Edition Order (Latest)</option>
          <option value="popular">Sort: Front-Page Rank (Reads)</option>
          <option value="likes">Sort: Most Liked</option>
          <option value="saves">Sort: Most Saved</option>
        </select>
      </div>

      {/* Broadsheet Story Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((article) => {
          const isPrivate = article.visibility === 'private';
          const plate = getPlateForCategory(article.category);
          const pageNum = pageNumberById.get(article.id) || 1;
          const frontRank = frontRankById.get(article.id) || null;
          const missingMeta: string[] = [];
          if (!article.subtitle?.trim()) missingMeta.push('subtitle');
          if (!article.imageCaption?.trim()) missingMeta.push('caption');

          return (
            <div
              key={article.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] transition hover:border-[#C5A047]/40"
            >
              {/* Colored Newspaper Plate Accent Bar */}
              <div className="h-1.5 w-full" style={{ backgroundColor: plate.color }} />

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="flex gap-4">
                  <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10">
                    <img
                      src={article.image}
                      alt={article.title}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/Logo-White-1.png';
                      }}
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                      P.{padPage(pageNum)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#18191B]"
                        style={{ backgroundColor: plate.color }}
                      >
                        {article.category}
                      </span>

                      {frontRank && !isPrivate && (
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                            frontRank === 1
                              ? 'bg-[#EAE06A]/20 text-[#EAE06A]'
                              : frontRank === 2
                              ? 'bg-[#66C3E5]/20 text-[#66C3E5]'
                              : 'bg-[#E88CAB]/20 text-[#E88CAB]'
                          }`}
                        >
                          <Star className="h-2.5 w-2.5 fill-current" />
                          Front #{frontRank}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleVisibility(article.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider transition ${
                          isPrivate
                            ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                            : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        }`}
                        title="Toggle public / private"
                      >
                        {isPrivate ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : (
                          <Globe className="h-2.5 w-2.5" />
                        )}
                        {isPrivate ? 'Draft' : 'Public'}
                      </button>
                    </div>

                    <h3 className="mt-2 line-clamp-2 font-cormorant text-xl font-light leading-tight text-white">
                      {article.title}
                    </h3>

                    <p className="mt-1 line-clamp-1 text-[11px] text-white/55">
                      {article.subtitle || article.excerpt}
                    </p>

                    <p className="mt-1.5 font-mono text-[10px] text-white/40">
                      {article.author} · {article.date} · {article.readingTime}
                    </p>
                  </div>
                </div>

                {missingMeta.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-1.5 text-[10px] text-amber-200/80">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    Missing printed {missingMeta.join(' & ')} — open Studio to complete.
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                  <div className="flex items-center gap-3 font-mono text-[10px] text-white/50">
                    <span className="inline-flex items-center gap-1" title="Reads / Priority">
                      <Eye className="h-3 w-3 text-[#C5A047]" />{' '}
                      {(article.popular || 0).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Likes">
                      <Heart className="h-3 w-3 text-[#E88CAB]" /> {article.likes || 0}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Saved clippings">
                      <Bookmark className="h-3 w-3 text-[#EAE06A]" /> {article.saves || 0}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {onPromoteFrontPage && frontRank !== 1 && (
                      <button
                        type="button"
                        onClick={() => onPromoteFrontPage(article.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white/60 transition hover:border-[#EAE06A]/60 hover:text-[#EAE06A]"
                        title="Promote to Front-Page Lead (#1)"
                      >
                        <Flame className="h-3 w-3" /> Lead #1
                      </button>
                    )}
                    <Link
                      to={`/blog/${article.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-white/10 p-1.5 text-white/65 transition hover:border-[#C5A047]/50 hover:text-[#E4CC7F]"
                      title="View live"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onEdit(article)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#C5A047]/35 bg-[#C5A047]/10 px-2.5 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black"
                      title="Edit in Gazette Studio"
                    >
                      <Pencil className="h-3 w-3" /> Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(article.id)}
                      className="rounded-lg border border-white/10 p-1.5 text-red-400 transition hover:border-red-500/40 hover:bg-red-500/10"
                      title="Delete story"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center text-xs text-white/50">
          No stories match your filters.
        </div>
      )}
    </div>
  );
}
