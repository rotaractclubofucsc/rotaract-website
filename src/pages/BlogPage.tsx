import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  Clock3,
  Eye,
  Heart,
  Mail,
  Search,
  Sparkles,
  Tag,
  TrendingUp,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  getArticles,
  getCachedSupabaseArticles,
  fetchArticlesFromSupabase,
  BLOG_CATEGORIES,
  Article
} from '../lib/blogData';
import { isSupabaseConfigured } from '../lib/supabase';
import { Reveal } from '../components/ui/Reveal';

type Filters = {
  query: string;
  category: string;
  year: string;
  sort: string;
  selectedTag: string;
};

const initialFilters: Filters = {
  query: '',
  category: 'All Stories',
  year: 'All years',
  sort: 'Latest',
  selectedTag: ''
};

export function BlogPage() {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [subscribed, setSubscribed] = useState(false);
  const [emailInput, setEmailInput] = useState('');

  const initialCached = isSupabaseConfigured ? getCachedSupabaseArticles() : getArticles();
  const [articles, setArticles] = useState<Article[]>(() => initialCached ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isSupabaseConfigured && initialCached === null
  );

  useEffect(() => {
    let active = true;
    const syncArticles = () => {
      if (!isSupabaseConfigured) {
        setArticles(getArticles());
        setIsLoading(false);
        return;
      }

      const cached = getCachedSupabaseArticles();
      if (cached !== null) {
        setArticles(cached);
        setIsLoading(false);
      }

      void fetchArticlesFromSupabase().then((rows) => {
        if (!active) return;
        if (rows !== null) {
          setArticles(rows.filter((item) => item.visibility !== 'private'));
        } else {
          setArticles(getArticles());
        }
        setIsLoading(false);
      });
    };
    syncArticles();
    window.addEventListener('storage', syncArticles);
    window.addEventListener('rotaract_articles_updated', syncArticles);
    return () => {
      active = false;
      window.removeEventListener('storage', syncArticles);
      window.removeEventListener('rotaract_articles_updated', syncArticles);
    };
  }, []);

  const totalReads = useMemo(
    () => articles.reduce((sum, a) => sum + (a.popular || 0), 0),
    [articles]
  );
  const totalLikes = useMemo(
    () => articles.reduce((sum, a) => sum + (a.likes || 0), 0),
    [articles]
  );
  const totalSaves = useMemo(
    () => articles.reduce((sum, a) => sum + (a.saves || 0), 0),
    [articles]
  );

  // Collect all unique tags
  const allTags = useMemo(() => {
    return Array.from(new Set(articles.flatMap((article) => article.tags)));
  }, [articles]);

  // Filtered & sorted stories
  const filteredArticles = useMemo(() => {
    const q = filters.query.toLowerCase().trim();
    return articles.filter((article) => {
      const matchQuery =
        !q ||
        `${article.title} ${article.subtitle || ''} ${article.author} ${article.category} ${article.tags.join(' ')} ${article.excerpt}`
          .toLowerCase()
          .includes(q);

      const matchCategory =
        filters.category === 'All Stories' || article.category === filters.category;

      const matchYear = filters.year === 'All years' || article.year === filters.year;

      const matchTag =
        !filters.selectedTag || article.tags.includes(filters.selectedTag);

      return matchQuery && matchCategory && matchYear && matchTag;
    }).sort((a, b) => {
      if (filters.sort === 'Most Popular') {
        return b.popular - a.popular;
      }
      if (filters.sort === 'Most Liked') {
        return b.likes - a.likes;
      }
      if (filters.sort === 'Quick Reads') {
        return parseInt(a.readingTime) - parseInt(b.readingTime);
      }
      // Latest: primary by year, then default
      return b.year.localeCompare(a.year);
    });
  }, [filters, articles]);

  const featured = articles[0];
  const popularArticles = [...articles].sort((a, b) => b.popular - a.popular).slice(0, 4);

  const isFiltered =
    filters.query !== '' ||
    filters.category !== 'All Stories' ||
    filters.year !== 'All years' ||
    filters.sort !== 'Latest' ||
    filters.selectedTag !== '';

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      setSubscribed(true);
      setEmailInput('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#ECECE8] pb-24 text-ink selection:bg-[#C5A047] selection:text-black dark:bg-[#0A0606] dark:text-white">
      {/* ── CINEMATIC HERO SECTION ─────────────────────────────────── */}
      <section className="relative isolate min-h-[580px] overflow-hidden px-6 pb-28 pt-24 md:min-h-[640px] md:pt-32">
        {/* Background Image with Gentle Gradient Overlay */}
        <img
          src="/3192413d-6ab1-4400-8553-9adae65bcc27.jpg"
          alt="Rotaractors sharing ideas and collaborating"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#ECECE8] via-transparent to-ink/40 dark:from-[#0A0606]" />

        {/* Ambient Blur Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 top-20 -z-10 h-96 w-96 rounded-full bg-[#C5A047]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 bottom-10 -z-10 h-80 w-80 rounded-full bg-[#0A2472]/30 blur-3xl"
        />

        {/* Rotating Dashed Gold Halo */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute right-[10%] top-24 hidden h-56 w-56 rounded-full border border-dashed border-[#C5A047]/30 lg:block"
        />

        <div className="mx-auto max-w-6xl">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/60">
            <Link to="/" className="transition-colors hover:text-[#C5A047]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#C5A047]">Journal & Blog</span>
          </nav>

          <Reveal className="max-w-3xl">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#C5A047]" />
              Rotaract UCSC Gazette
            </div>

            <h1 className="mt-6 font-cormorant text-5xl font-light uppercase leading-[1.05] tracking-[0.04em] text-white md:text-7xl">
              Stories That <br />
              <span className="italic text-[#C5A047]">Shape Tomorrow.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-white/75 md:text-lg">
              Field notes, personal reflections, and behind-the-scenes dispatches from the young
              leaders, innovators, and changemakers of the Rotaract Club of UCSC.
            </p>
          </Reveal>

          {/* Search Box in Hero */}
          <Reveal delay={0.12} className="mt-10 max-w-2xl">
            <div className="group relative flex items-center rounded-full border border-white/25 bg-black/40 px-5 py-3.5 backdrop-blur-xl transition-all focus-within:border-[#C5A047] focus-within:bg-black/60 hover:border-white/40">
              <Search className="h-5 w-5 text-[#C5A047] shrink-0" />
              <input
                type="text"
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="Search articles by keyword, author, avenue or topic..."
                className="ml-3 w-full bg-transparent text-sm text-white placeholder-white/50 outline-none"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, query: '' })}
                  className="rounded-full p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </Reveal>

          {/* Quick Metrics Bar */}
          <Reveal
            delay={0.2}
            className="mt-12 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/15 bg-white/10 sm:grid-cols-4"
          >
            {[
              { label: 'Published Stories', value: isLoading ? '…' : String(articles.length).padStart(2, '0'), icon: BookOpen },
              { label: 'Total Reads', value: isLoading ? '…' : totalReads.toLocaleString(), icon: Eye },
              { label: 'Total Likes', value: isLoading ? '…' : totalLikes.toLocaleString(), icon: Heart },
              { label: 'Total Saves', value: isLoading ? '…' : totalSaves.toLocaleString(), icon: Bookmark }
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="bg-black/45 p-5 backdrop-blur-md">
                <Icon className="h-4 w-4 text-[#C5A047]" />
                <p className="mt-3 font-cormorant text-3xl font-light text-white">{value}</p>
                <p className="mt-1 text-[11px] font-medium tracking-wider uppercase text-white/50">
                  {label}
                </p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ── FILTER & CATEGORY NAVIGATION ───────────────────────────── */}
      <section className="relative z-10 mx-auto -mt-6 max-w-6xl px-6">
        <div className="rounded-3xl border border-white/70 bg-white/90 p-4 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#120E15]/90">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {BLOG_CATEGORIES.map((cat) => {
                const isSelected = filters.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilters({ ...filters, category: cat })}
                    className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-all ${
                      isSelected
                        ? 'bg-[#C5A047] text-black shadow-md'
                        : 'bg-black/5 text-ink/75 hover:bg-black/10 dark:bg-white/5 dark:text-white/75 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Year & Sort Selectors */}
            <div className="flex items-center gap-2">
              <select
                value={filters.year}
                onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                aria-label="Filter by year"
                className="rounded-xl border border-ink/10 bg-[#ECECE8] px-3.5 py-2 text-xs font-semibold tracking-wider uppercase text-ink outline-none transition focus:border-[#C5A047] dark:border-white/10 dark:bg-white/5 dark:text-white"
              >
                <option value="All years">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>

              <select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                aria-label="Sort articles"
                className="rounded-xl border border-ink/10 bg-[#ECECE8] px-3.5 py-2 text-xs font-semibold tracking-wider uppercase text-ink outline-none transition focus:border-[#C5A047] dark:border-white/10 dark:bg-white/5 dark:text-white"
              >
                <option value="Latest">Latest</option>
                <option value="Most Popular">Most Read</option>
                <option value="Most Liked">Most Liked</option>
                <option value="Quick Reads">Quick Reads</option>
              </select>

              {isFiltered && (
                <button
                  type="button"
                  onClick={() => setFilters(initialFilters)}
                  className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-500/20 dark:text-red-400"
                >
                  <X className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>

          {/* Quick Tag Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/5 pt-3 dark:border-white/10">
            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/45 dark:text-white/45">
              <Tag className="h-3 w-3 text-[#C5A047]" /> Topics:
            </span>
            {allTags.slice(0, 7).map((tag) => {
              const isSelected = filters.selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setFilters({
                      ...filters,
                      selectedTag: isSelected ? '' : tag
                    })
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    isSelected
                      ? 'bg-[#0A2472] text-white dark:bg-[#C5A047] dark:text-black'
                      : 'bg-black/5 text-ink/65 hover:bg-black/10 dark:bg-white/5 dark:text-white/65 dark:hover:bg-white/10'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FEATURED EDITORIAL STORY ───────────────────────────────── */}
      {!isLoading && !isFiltered && featured && (
        <section className="mx-auto max-w-6xl px-6 pt-16">
          <Reveal>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#C5A047]" />
              <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#0A2472] dark:text-[#C5A047]">
                Featured Editorial Read
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <article className="group relative mt-6 grid overflow-hidden rounded-4xl border border-[#C5A047]/30 bg-[#0A0606] shadow-2xl transition duration-500 hover:border-[#C5A047]/60 md:grid-cols-2">
              <div className="relative min-h-[360px] overflow-hidden md:min-h-[460px]">
                <img
                  src={featured.image}
                  alt={featured.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0606] via-transparent to-transparent md:hidden" />
                <div className="absolute left-6 top-6 rounded-full border border-white/20 bg-black/60 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#C5A047] backdrop-blur-md">
                  ★ Editor&apos;s Pick
                </div>
              </div>

              <div className="flex flex-col justify-between p-8 text-white sm:p-10 md:p-12">
                <div>
                  <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-white/60">
                    <span className="text-[#C5A047]">{featured.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" /> {featured.readingTime}
                    </span>
                    <span>•</span>
                    <span>{featured.date}</span>
                  </div>

                  <h2 className="mt-5 font-cormorant text-3xl font-light uppercase leading-tight tracking-[0.04em] text-white transition group-hover:text-[#C5A047] sm:text-4xl md:text-5xl">
                    {featured.title}
                  </h2>

                  <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
                    {featured.subtitle || featured.excerpt}
                  </p>
                </div>

                <div className="mt-8 border-t border-white/10 pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={featured.authorDetails.avatar}
                        alt={featured.authorDetails.name}
                        className="h-11 w-11 rounded-full border border-[#C5A047] object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/Logo-White-1.png';
                        }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">{featured.authorDetails.name}</p>
                        <p className="text-xs text-white/50">{featured.authorDetails.role}</p>
                      </div>
                    </div>

                    <Link
                      to={`/blog/${featured.id}`}
                      className="inline-flex items-center gap-2 rounded-full border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition-all hover:bg-transparent hover:text-[#C5A047]"
                    >
                      Read Story <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        </section>
      )}

      {/* ── ARTICLES GRID & SIDEBAR SECTION ────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <Reveal className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#0A2472] dark:text-[#C5A047]">
              The Rotaract Archive
            </p>
            <h2 className="mt-2 font-cormorant text-4xl font-light uppercase tracking-[0.04em] text-ink dark:text-white">
              {filters.category === 'All Stories' ? 'Fresh Dispatches.' : `${filters.category} Stories.`}
            </h2>
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-ink/50 dark:text-white/50">
            Showing {filteredArticles.length} of {articles.length} Stories
          </span>
        </Reveal>

        <div>
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="animate-pulse overflow-hidden rounded-3xl border border-black/5 bg-white shadow-soft dark:border-white/10 dark:bg-[#120E15]"
                >
                  <div className="aspect-[16/10] bg-black/10 dark:bg-white/10" />
                  <div className="space-y-3 p-6">
                    <div className="h-3 w-1/3 rounded bg-black/10 dark:bg-white/10" />
                    <div className="h-6 w-4/5 rounded bg-black/10 dark:bg-white/10" />
                    <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
                    <div className="h-4 w-2/3 rounded bg-black/10 dark:bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article, index) => (
                <Reveal key={article.id} delay={index * 0.05}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-black/5 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl dark:border-white/10 dark:bg-[#120E15]">
                    {/* Card Thumbnail */}
                    <Link
                      to={`/blog/${article.id}`}
                      className="relative aspect-[16/10] overflow-hidden"
                    >
                      <img
                        loading="lazy"
                        src={article.image}
                        alt={article.title}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <span className="absolute left-4 top-4 rounded-full border border-black/10 bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0A2472] shadow-sm backdrop-blur-md dark:border-white/20 dark:bg-black/80 dark:text-[#C5A047]">
                        {article.category}
                      </span>
                      <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
                        <span className="inline-flex items-center gap-1" title="Reads">
                          <Eye className="h-3 w-3 text-[#C5A047]" /> {article.popular || 0}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Likes">
                          <Heart className="h-3 w-3 text-red-400" /> {article.likes || 0}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Saves">
                          <Bookmark className="h-3 w-3 text-[#C5A047]" /> {article.saves || 0}
                        </span>
                      </div>
                    </Link>

                    {/* Card Details */}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-2 text-xs text-ink/50 dark:text-white/50">
                        <Calendar className="h-3 w-3 text-[#C5A047]" />
                        <span>{article.date}</span>
                        <span>•</span>
                        <Clock3 className="h-3 w-3 text-[#C5A047]" />
                        <span>{article.readingTime}</span>
                      </div>

                      <h3 className="mt-3 break-words [overflow-wrap:anywhere] font-cormorant text-2xl font-light uppercase leading-snug tracking-[0.03em] text-ink transition-colors duration-200 group-hover:text-[#0A2472] dark:text-white dark:group-hover:text-[#C5A047]">
                        <Link to={`/blog/${article.id}`}>{article.title}</Link>
                      </h3>

                      <p className="mt-2.5 flex-1 break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-ink/65 line-clamp-3 dark:text-white/65">
                        {article.excerpt}
                      </p>

                      {/* Author & Read More */}
                      <div className="mt-5 flex items-center justify-between border-t border-ink/5 pt-4 dark:border-white/10">
                        <div className="flex items-center gap-2">
                          <img
                            src={article.authorDetails.avatar}
                            alt={article.author}
                            className="h-7 w-7 rounded-full border border-[#C5A047]/50 object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/Logo-White-1.png';
                            }}
                          />
                          <span className="text-xs font-semibold text-ink/80 dark:text-white/80">
                            {article.author}
                          </span>
                        </div>

                        <Link
                          to={`/blog/${article.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#0A2472] transition hover:translate-x-1 dark:text-[#C5A047]"
                        >
                          Read <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#C5A047]/40 bg-white/50 p-12 text-center backdrop-blur-md dark:bg-white/5">
              <BookOpen className="mx-auto h-10 w-10 text-[#C5A047]" />
              <h3 className="mt-4 font-cormorant text-2xl font-light uppercase text-ink dark:text-white">
                No Stories Found
              </h3>
              <p className="mt-2 text-sm text-ink/60 dark:text-white/60">
                We couldn&apos;t find any stories matching your current filter criteria.
              </p>
              <button
                type="button"
                onClick={() => setFilters(initialFilters)}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#C5A047] bg-[#C5A047] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>

        {/* Bottom: Editorial Discovery Grid (Most Read, Browse by Avenue, The Rotaract Gazette) */}
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {/* Most Read Box */}
          <Reveal className="h-full">
            <div className="flex h-full flex-col rounded-3xl border border-[#C5A047]/20 bg-[#0A0606] p-7 text-white shadow-xl">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#C5A047]" />
                <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                  Most Read Articles
                </p>
              </div>

              <div className="mt-6 space-y-5">
                {popularArticles.map((article, index) => (
                  <Link
                    key={article.id}
                    to={`/blog/${article.id}`}
                    className="group flex gap-3.5 transition-colors"
                  >
                    <span className="font-cormorant text-2xl font-light text-[#C5A047]/60">
                      0{index + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold leading-snug text-white/90 transition group-hover:text-[#C5A047]">
                        {article.title}
                      </h4>
                      <p className="mt-1 flex items-center gap-2 text-[11px] text-white/45">
                        <span>{article.category}</span>
                        <span>•</span>
                        <span>{article.popular} reads</span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Browse by Avenue */}
          <Reveal delay={0.06} className="h-full">
            <div className="flex h-full flex-col rounded-3xl border border-ink/10 bg-white p-7 shadow-soft dark:border-white/10 dark:bg-[#120E15]">
              <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#0A2472] dark:text-[#C5A047]">
                Browse by Avenue
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  'Leadership',
                  'Community',
                  'Projects',
                  'Culture',
                  'Professional Development',
                  'International'
                ].map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setFilters({ ...filters, category })}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      filters.category === category
                        ? 'bg-[#C5A047] text-black font-bold'
                        : 'bg-[#ECECE8] text-ink hover:bg-[#0A2472] hover:text-white dark:bg-white/5 dark:text-white dark:hover:bg-[#C5A047] dark:hover:text-black'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <p className="mt-7 font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#0A2472] dark:text-[#C5A047]">
                Popular Topics
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setFilters({ ...filters, selectedTag: tag })}
                    className={`text-xs transition ${
                      filters.selectedTag === tag
                        ? 'font-bold text-[#0A2472] dark:text-[#C5A047]'
                        : 'text-ink/60 hover:text-[#0A2472] dark:text-white/60 dark:hover:text-[#C5A047]'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Journal Mission Card */}
          <Reveal delay={0.12} className="h-full">
            <div className="flex h-full flex-col justify-between rounded-3xl border border-[#C5A047]/20 bg-gradient-to-br from-[#0A2472]/15 to-[#C5A047]/10 p-7 backdrop-blur-md">
              <div>
                <Sparkles className="h-5 w-5 text-[#C5A047]" />
                <h4 className="mt-3 font-cormorant text-xl font-light uppercase text-ink dark:text-white">
                  The Rotaract Gazette
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-ink/70 dark:text-white/70">
                  An open publishing platform documenting student innovation, grassroots service, and
                  character-building milestones at the University of Colombo School of Computing.
                </p>
              </div>
              <Link
                to="/contact"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A2472] transition hover:text-[#C5A047] dark:text-[#C5A047]"
              >
                Submit an Article Pitch <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── CALL TO ACTION / NEWSLETTER ────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 pt-6">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-4xl border border-[#C5A047]/30 bg-[#0A0606] px-8 py-16 text-center shadow-2xl sm:px-16 md:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C5A047]/10 blur-3xl"
            />
            <Sparkles className="mx-auto h-7 w-7 text-[#C5A047]" />
            <h2 className="mt-4 font-cormorant text-3xl font-light uppercase tracking-[0.04em] text-white sm:text-5xl">
              Have a story from your Rotaract journey?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
              Every project, late-night planning session, and community milestone deserves to be
              remembered. Write with our editorial team and inspire the next generation.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter your email for story alerts"
                  className="w-full rounded-full border border-white/20 bg-white/10 py-3.5 pl-11 pr-4 text-xs text-white placeholder-white/50 outline-none transition focus:border-[#C5A047]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C5A047] bg-[#C5A047] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
              >
                {subscribed ? (
                  <>
                    <Check className="h-4 w-4" /> Subscribed!
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </form>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
