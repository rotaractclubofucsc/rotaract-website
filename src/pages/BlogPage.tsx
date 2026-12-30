import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Bookmark, Check, Eye, Heart, Mail, Search, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import {
  BLOG_CATEGORIES,
  fetchArticlesFromSupabase,
  getArticles,
  getCachedSupabaseArticles,
  sortArticlesLatest,
  type Article
} from '../lib/blogData';
import { isSupabaseConfigured } from '../lib/supabase';
import { subscribeNewsletter } from '../lib/siteContentData';
import { useNewspaper } from '../components/newspaper/NewspaperContext';
import { PressStage } from '../components/newspaper/PressStage';
import { PrintingPressIntro } from '../components/newspaper/PrintingPressIntro';
import {
  CmykRegisterText,
  CropMarks,
  FoldedBroadsheet,
  HalftoneBox,
  RegistrationBar,
  TypesetterText
} from '../components/newspaper/NewspaperEffects';
import {
  ContentsDrawer,
  NewspaperColophon,
  NewspaperTopNav,
  PressBottomDock
} from '../components/newspaper/NewspaperChrome';
import { NewsroomPuzzle } from '../components/newspaper/NewsroomPuzzle';
import {
  EDITION_PLATES,
  formatDatelineCity,
  formatEditionDate,
  getPlateForCategory,
  padPage
} from '../components/newspaper/newspaperTheme';
import '../styles/newspaper.css';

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
  const location = useLocation();
  const navState = location.state as { restoreBlogScroll?: boolean; fromNewspaper?: boolean } | null;
  const shouldRestoreScroll = Boolean(navState?.restoreBlogScroll);
  const cameFromNewspaper = Boolean(navState?.fromNewspaper);

  const {
    edition,
    motionEnabled,
    pressIntroActive,
    triggerPressIntro,
    setDockState,
    navigateWithPress,
    consumeSavedBlogScroll
  } = useNewspaper();

  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeMsg, setSubscribeMsg] = useState<string | null>(null);
  const [subscribing, setSubscribing] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [isBelowFold, setIsBelowFold] = useState(shouldRestoreScroll);

  const foldAnchorRef = useRef<HTMLDivElement>(null);
  const didCheckIntroRef = useRef(false);

  const [articles, setArticles] = useState<Article[]>(
    () => getCachedSupabaseArticles() ?? getArticles()
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Restore exact blog list scroll position when returning from an article
  useLayoutEffect(() => {
    if (!shouldRestoreScroll) return;
    const savedY = consumeSavedBlogScroll();
    if (savedY !== null && savedY > 0) {
      window.scrollTo({ top: savedY, behavior: 'auto' });
      return;
    }
    const el = document.getElementById('latest-dispatches');
    if (el) {
      window.scrollTo({ top: Math.max(0, el.offsetTop - 52), behavior: 'auto' });
    }
  }, [consumeSavedBlogScroll, shouldRestoreScroll]);

  // Play press intro on every fresh arrival to /blog (full refresh already boots active)
  useEffect(() => {
    if (didCheckIntroRef.current) return;
    didCheckIntroRef.current = true;
    if (shouldRestoreScroll || cameFromNewspaper) return;
    if (motionEnabled && !pressIntroActive) {
      triggerPressIntro(true);
    }
  }, [cameFromNewspaper, motionEnabled, pressIntroActive, shouldRestoreScroll, triggerPressIntro]);

  // Sync Supabase + localStorage articles cleanly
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

  // Scroll progress tracking for bottom press dock
  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / max));
      setDockState({
        pageLabel: 'Page 1 · Fold',
        statusText: isBelowFold ? 'Below the fold' : 'Above the fold',
        progress: pct
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isBelowFold, setDockState]);

  const handleFoldStateChange = useCallback((below: boolean) => {
    setIsBelowFold(below);
  }, []);

  // Latest-first canonical order (used for Page numbering & Latest Dispatches default)
  const latestArticles = useMemo(() => sortArticlesLatest(articles), [articles]);

  // Map article id -> canonical broadsheet page number
  const pageNumberById = useMemo(() => {
    const map = new Map<string, number>();
    latestArticles.forEach((a, i) => map.set(a.id, i + 1));
    return map;
  }, [latestArticles]);

  // Top 3 most popular articles for front-page headlines
  const popularTop3 = useMemo(() => {
    return [...articles]
      .sort((a, b) => (b.popular || 0) - (a.popular || 0))
      .slice(0, 3);
  }, [articles]);

  const totalReads = useMemo(() => articles.reduce((s, a) => s + (a.popular || 0), 0), [articles]);
  const totalLikes = useMemo(() => articles.reduce((s, a) => s + (a.likes || 0), 0), [articles]);
  const totalSaves = useMemo(() => articles.reduce((s, a) => s + (a.saves || 0), 0), [articles]);

  const allTags = useMemo(() => Array.from(new Set(articles.flatMap((a) => a.tags))), [articles]);

  const years = useMemo(() => {
    const set = new Set(articles.map((a) => a.year).filter(Boolean));
    return ['All years', ...Array.from(set).sort((a, b) => b.localeCompare(a))];
  }, [articles]);

  // Filtered & sorted list (defaults strictly to Latest date descending!)
  const filteredArticles = useMemo(() => {
    const q = filters.query.toLowerCase().trim();
    const base = articles.filter((article) => {
      const matchQuery =
        !q ||
        `${article.title} ${article.subtitle || ''} ${article.author} ${article.category} ${article.tags.join(' ')} ${article.excerpt}`
          .toLowerCase()
          .includes(q);
      const matchCategory =
        filters.category === 'All Stories' || article.category === filters.category;
      const matchYear = filters.year === 'All years' || article.year === filters.year;
      const matchTag = !filters.selectedTag || article.tags.includes(filters.selectedTag);
      return matchQuery && matchCategory && matchYear && matchTag;
    });

    if (filters.sort === 'Most Popular') {
      return [...base].sort((a, b) => (b.popular || 0) - (a.popular || 0));
    }
    if (filters.sort === 'Most Liked') {
      return [...base].sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }
    if (filters.sort === 'Quick Reads') {
      return [...base].sort((a, b) => (parseInt(a.readingTime) || 99) - (parseInt(b.readingTime) || 99));
    }
    return sortArticlesLatest(base);
  }, [articles, filters]);

  const activePlateKey = useMemo(() => {
    const found = EDITION_PLATES.find(
      (p) => p.category.toLowerCase() === filters.category.toLowerCase()
    );
    return found ? found.key : 'front';
  }, [filters.category]);

  const isFiltered =
    filters.query !== '' ||
    filters.category !== 'All Stories' ||
    filters.year !== 'All years' ||
    filters.sort !== 'Latest' ||
    filters.selectedTag !== '';

  const openArticle = (article: Article) => {
    const pg = padPage(pageNumberById.get(article.id) ?? 1);
    const plate = getPlateForCategory(article.category);
    navigateWithPress(`/blog/${article.id}`, {
      title: article.title,
      pageLabel: `Page ${pg} · ${article.category}`,
      plateColor: plate.color,
      direction: 'forward',
      saveBlogScroll: true
    });
  };

  const handlePlateSelect = (category: string) => {
    setFilters((prev) => ({ ...prev, category }));
    if (category !== 'All Stories') {
      document.getElementById('latest-dispatches')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || subscribing) return;
    setSubscribing(true);
    setSubscribeMsg(null);
    const res = await subscribeNewsletter(emailInput, 'blog_gazette');
    setSubscribing(false);
    if (res.ok) {
      setSubscribed(true);
      setSubscribeMsg(
        res.alreadySubscribed ? 'You are already subscribed.' : 'Subscribed to fresh editions.'
      );
      setEmailInput('');
      window.setTimeout(() => {
        setSubscribed(false);
        setSubscribeMsg(null);
      }, 5000);
    } else {
      setSubscribeMsg(res.error || 'Could not subscribe right now.');
    }
  };

  const leadStory = popularTop3[0];
  const secondaryStory = popularTop3[1];
  const thirdStory = popularTop3[2];

  const todayFormatted = useMemo(() => formatEditionDate(new Date()), []);

  return (
    <div
      data-edition={edition}
      className="np-root min-h-screen overflow-x-clip transition-colors duration-300"
      style={{ backgroundColor: 'var(--np-desk)', color: 'var(--np-ink)' }}
    >
      <PrintingPressIntro />
      <NewspaperTopNav />

      <PressStage mode="front">
        <main className="mx-auto max-w-[1220px] px-2.5 pb-12 pt-4 sm:px-6 sm:pt-6">
          <FoldedBroadsheet
            onFoldStateChange={handleFoldStateChange}
            upper={
              <section className="np-paper-grain relative w-full min-w-0 border px-4 pb-8 pt-5 sm:px-10 sm:pt-8 md:px-12" style={{ borderColor: 'var(--np-rule)' }}>
          <CropMarks />

          {/* Registration Color Bar */}
          <RegistrationBar activeKey={activePlateKey} onSelect={handlePlateSelect} />

          {/* 3-Column Broadsheet Masthead */}
          <div className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-12">
            {/* Left Desk Weather/Campus Info */}
            <div className="hidden md:col-span-3 md:block">
              <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                Colombo Desk
              </p>
              <p className="mt-0.5 font-np-display text-4xl leading-none">28°</p>
              <p className="mt-1 font-np-mono text-[10px]" style={{ color: 'var(--np-ink-muted)' }}>
                Reid Ave · UCSC Campus
              </p>
            </div>

            {/* Center Monumental Masthead */}
            <div className="text-center md:col-span-6">
              <p className="font-np-mono text-[10px] uppercase tracking-[0.28em]" style={{ color: 'var(--np-ink-faint)' }}>
                Official Digital Broadsheet of RACUCSC
              </p>
              <h1
                className="mt-1 font-np-display leading-[0.88] tracking-[-0.02em]"
                style={{ fontSize: 'clamp(3.1rem, 7.6vw, 5.8rem)' }}
              >
                The UCSC Blog
              </h1>
            </div>

            {/* Right Edition Stamp */}
            <div className="flex items-baseline justify-between border-t pt-2 md:col-span-3 md:block md:border-t-0 md:pt-0 md:text-right" style={{ borderColor: 'var(--np-rule)' }}>
              <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                Edition
              </p>
              <p className="font-np-display text-3xl leading-none md:mt-0.5 md:text-4xl">No.01</p>
              <p className="hidden font-np-mono text-[10px] md:mt-1 md:block" style={{ color: 'var(--np-ink-muted)' }}>
                Free. Unfold to read.
              </p>
            </div>
          </div>

          {/* Double-Ruled Dateline */}
          <div
            className="mt-5 flex flex-wrap items-center justify-between gap-2 border-y py-2 font-np-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ borderColor: 'var(--np-rule-strong)' }}
          >
            <span>{todayFormatted}</span>
            <span className="hidden font-semibold sm:inline" style={{ color: 'var(--np-ink)' }}>
              RACUCSC · Every story lived. Every voice printed.
            </span>
            <span style={{ color: 'var(--np-ink-muted)' }}>Colombo Edition</span>
          </div>

          {/* Giant Broadsheet Banner Headline */}
          <div className="mt-7 max-w-full text-center sm:mt-9">
            <div
              className="max-w-full break-words font-np-display leading-[0.86] tracking-[-0.025em]"
              style={{ fontSize: 'clamp(2.6rem, 11vw, 8.6rem)' }}
            >
              <CmykRegisterText delay={0.1}>RACUCSC Voices</CmykRegisterText>
            </div>

            <div
              className="mt-2.5 px-3 py-2 sm:mt-3.5 sm:px-6 sm:py-3"
              style={{ backgroundColor: 'var(--np-slab-bg)', color: 'var(--np-slab-ink)' }}
            >
              <div
                className="max-w-full break-words font-np-display leading-[0.88] tracking-[-0.025em]"
                style={{ fontSize: 'clamp(2.15rem, 9.2vw, 7.6rem)' }}
              >
                fresh off the press
              </div>
            </div>
          </div>

          <p className="mt-4 font-np-serif text-sm italic sm:text-base" style={{ color: 'var(--np-ink-muted)' }}>
            Popular headlines rise above the fold — latest RACUCSC dispatches unfold below.
          </p>

          {/* ── TOP 3 POPULAR BLOGS — FRONT-PAGE HEADLINES ───────────────── */}
          <div className="mt-7 border-t pt-6" style={{ borderColor: 'var(--np-rule)' }}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--np-ink-faint)' }}>
                Top 3 Popular Dispatches · Front-Page Headlines
              </p>
              <span className="font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: '#EAE06A' }}>
                ★ Most Read by RACUCSC
              </span>
            </div>

            {isLoading ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="h-[360px] animate-pulse border lg:col-span-7" style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)' }} />
                <div className="space-y-4 lg:col-span-5">
                  <div className="h-40 animate-pulse border" style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)' }} />
                  <div className="h-40 animate-pulse border" style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)' }} />
                </div>
              </div>
            ) : (
              <div className="grid gap-7 lg:grid-cols-12">
                {/* #1 Most Popular Story — Lead Broadsheet Feature */}
                {leadStory && (
                  <article className="group flex min-w-0 flex-col justify-between lg:col-span-7">
                    <button
                      type="button"
                      onClick={() => openArticle(leadStory)}
                      className="block w-full min-w-0 text-left focus:outline-none"
                    >
                      <HalftoneBox
                        src={leadStory.image}
                        alt={leadStory.title}
                        aspectClass="aspect-[16/10]"
                        motif="heroSun"
                        caption={leadStory.imageCaption || leadStory.category}
                      />

                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <span
                          className="px-2 py-0.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#18191B]"
                          style={{ backgroundColor: '#EAE06A' }}
                        >
                          01 · Top Read · Page {padPage(pageNumberById.get(leadStory.id) ?? 1)}
                        </span>
                        <span className="font-np-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--np-ink-faint)' }}>
                          {(leadStory.popular || 0).toLocaleString()} reads · {leadStory.readingTime}
                        </span>
                      </div>

                      <h2
                        className="mt-2.5 break-words [overflow-wrap:anywhere] font-np-display leading-[0.98] transition-colors group-hover:text-[#EAE06A]"
                        style={{ fontSize: 'clamp(2rem, 4.2vw, 3.3rem)' }}
                      >
                        <CmykRegisterText>{leadStory.title}</CmykRegisterText>
                      </h2>
                    </button>

                    <div className="mt-3">
                      <TypesetterText
                        text={leadStory.excerpt}
                        dateline={formatDatelineCity(leadStory.date)}
                        lines={3}
                        seed={leadStory.id}
                        className="font-np-serif text-sm leading-relaxed sm:text-[15px]"
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--np-rule)' }}>
                      <span className="font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--np-ink-muted)' }}>
                        By {leadStory.author}
                      </span>
                      <button
                        type="button"
                        onClick={() => openArticle(leadStory)}
                        className="inline-flex items-center gap-1.5 font-np-serif text-sm italic underline underline-offset-4 transition hover:text-[#66C3E5]"
                        style={{ color: '#66C3E5' }}
                      >
                        Continued on page {pageNumberById.get(leadStory.id) ?? 1} <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                )}

                {/* Right Column: #2 & #3 Popular Headlines + Compact Edition INDEX */}
                <div className="flex min-w-0 flex-col gap-5 lg:col-span-5 lg:border-l lg:pl-7" style={{ borderColor: 'var(--np-rule)' }}>
                  {/* #2 Popular Story */}
                  {secondaryStory && (
                    <article className="group min-w-0 border-b pb-5" style={{ borderColor: 'var(--np-rule)' }}>
                      <div
                        className="flex items-center justify-between px-3 py-2"
                        style={{ backgroundColor: 'var(--np-slab-bg)', color: 'var(--np-slab-ink)' }}
                      >
                        <span className="font-np-display text-2xl leading-none">
                          {secondaryStory.category}
                        </span>
                        <span
                          className="inline-flex items-center gap-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.12em]"
                        >
                          <span className="h-2.5 w-7 bg-[#66C3E5]" />
                          Page {padPage(pageNumberById.get(secondaryStory.id) ?? 2)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openArticle(secondaryStory)}
                        className="mt-3 block w-full text-left"
                      >
                        <p className="font-np-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: '#66C3E5' }}>
                          02 · Popular Headline · {(secondaryStory.popular || 0).toLocaleString()} reads
                        </p>
                        <h3 className="mt-1 break-words [overflow-wrap:anywhere] font-np-display text-3xl leading-[1.02] transition-colors group-hover:text-[#66C3E5]">
                          {secondaryStory.title}
                        </h3>
                      </button>

                      <div className="mt-2.5">
                        <TypesetterText
                          text={secondaryStory.excerpt}
                          dateline={formatDatelineCity(secondaryStory.date)}
                          lines={2}
                          seed={secondaryStory.id}
                          delay={0.12}
                          className="font-np-serif text-[13.5px] leading-relaxed"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => openArticle(secondaryStory)}
                        className="mt-2.5 inline-flex items-center gap-1 font-np-serif text-xs italic underline underline-offset-4 transition hover:text-[#EAE06A]"
                        style={{ color: '#66C3E5' }}
                      >
                        Continued on page {pageNumberById.get(secondaryStory.id) ?? 2} →
                      </button>
                    </article>
                  )}

                  {/* #3 Popular Story */}
                  {thirdStory && (
                    <article className="group min-w-0 border-b pb-5" style={{ borderColor: 'var(--np-rule)' }}>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2 py-0.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#18191B]"
                          style={{ backgroundColor: '#E88CAB' }}
                        >
                          03 · Popular · Page {padPage(pageNumberById.get(thirdStory.id) ?? 3)}
                        </span>
                        <span className="font-np-mono text-[10px]" style={{ color: 'var(--np-ink-faint)' }}>
                          {(thirdStory.popular || 0).toLocaleString()} reads
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openArticle(thirdStory)}
                        className="mt-2.5 block w-full text-left"
                      >
                        <h3 className="break-words [overflow-wrap:anywhere] font-np-display text-[1.7rem] leading-[1.05] transition-colors group-hover:text-[#E88CAB]">
                          {thirdStory.title}
                        </h3>
                      </button>

                      <div className="mt-2">
                        <TypesetterText
                          text={thirdStory.excerpt}
                          dateline={formatDatelineCity(thirdStory.date)}
                          lines={2}
                          seed={thirdStory.id}
                          delay={0.22}
                          className="font-np-serif text-[13px] leading-relaxed"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => openArticle(thirdStory)}
                        className="mt-2 inline-flex items-center gap-1 font-np-serif text-xs italic underline underline-offset-4 transition hover:text-[#EAE06A]"
                        style={{ color: '#E88CAB' }}
                      >
                        Continued on page {pageNumberById.get(thirdStory.id) ?? 3} →
                      </button>
                    </article>
                  )}

                  {/* Compact Boxed Edition INDEX */}
                  <div className="border" style={{ borderColor: 'var(--np-rule-strong)' }}>
                    <div
                      className="px-3 py-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.2em]"
                      style={{ backgroundColor: 'var(--np-slab-bg)', color: 'var(--np-slab-ink)' }}
                    >
                      Index
                    </div>
                    <div className="divide-y px-3 py-1" style={{ borderColor: 'var(--np-rule)' }}>
                      {[
                        { label: 'Front Page · Top 3', pg: '01', target: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
                        { label: 'Latest Dispatches', pg: '02', target: () => document.getElementById('latest-dispatches')?.scrollIntoView({ behavior: 'smooth' }) },
                        { label: 'Newsroom Puzzle', pg: '03', target: () => document.getElementById('newsroom-desk')?.scrollIntoView({ behavior: 'smooth' }) },
                        { label: 'Subscribe & Pitch', pg: '04', target: () => document.getElementById('newsroom-desk')?.scrollIntoView({ behavior: 'smooth' }) }
                      ].map((row) => (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.target}
                          className="flex w-full items-center justify-between py-1.5 text-left font-np-mono text-[11px] transition hover:text-[#EAE06A]"
                          style={{ borderColor: 'var(--np-rule)' }}
                        >
                          <span style={{ color: 'var(--np-ink-muted)' }}>{row.label}</span>
                          <span className="font-semibold">{row.pg}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Fold Seam Strip */}
          <div
            ref={foldAnchorRef}
            className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-4"
            style={{ borderColor: 'var(--np-rule-strong)' }}
          >
            <p className="font-np-serif text-xs italic sm:text-sm" style={{ color: 'var(--np-ink-muted)' }}>
              This newspaper, folded. Our latest RACUCSC stories are below the fold.{' '}
              <button
                type="button"
                onClick={() =>
                  document.getElementById('latest-dispatches')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center gap-1 underline underline-offset-4 transition hover:text-[#EAE06A]"
                style={{ color: '#66C3E5' }}
              >
                Unfold to read it <ArrowDown className="h-3 w-3" />
              </button>
            </p>
            <span className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--np-ink-faint)' }}>
              Fold
            </span>
          </div>
              </section>
            }
            lower={
              <section
                id="latest-dispatches"
                className="np-paper-grain relative w-full min-w-0 border-x border-b px-4 pb-10 pt-8 scroll-mt-14 sm:px-10 sm:pt-10 md:px-12"
                style={{ borderColor: 'var(--np-rule)' }}
              >
            {/* 3-Column Editorial Dispatch Note */}
            <div className="border-t pt-4" style={{ borderColor: 'var(--np-rule)' }}>
              <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--np-ink-faint)' }}>
                From Below the Fold · The Rotaract Club of UCSC Gazette
              </p>

              <div className="mt-4 grid gap-6 md:grid-cols-3">
                <p className="font-np-serif text-[14px] leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
                  <strong className="font-np-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--np-ink)' }}>
                    AT REID AVENUE.
                  </strong>{' '}
                  Every project leaves behind more than metrics — it leaves late-night planning notes,
                  quiet breakthroughs, and voices of students building impact across Sri Lanka.
                </p>
                <p className="font-np-serif text-[14px] leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
                  Every headline above the fold marks what our readers visited most. Unfold below
                  for the full chronicle, arranged chronologically from the very latest dispatch to
                  our archival stories.
                </p>
                <p className="font-np-serif text-[14px] leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
                  Hover over any halftone plate with your cursor to lift the printer&apos;s loupe and
                  inspect the original photograph in full press color.{' '}
                  <Link to="/contact" className="underline underline-offset-4 transition hover:text-[#EAE06A]" style={{ color: '#66C3E5' }}>
                    Submit a pitch →
                  </Link>
                </p>
              </div>
            </div>

            {/* 4 Giant Newspaper Stats (like 22 | 11 | 57% | 1941) */}
            <div className="mt-9 grid grid-cols-2 border-y lg:grid-cols-4" style={{ borderColor: 'var(--np-rule-strong)' }}>
              {[
                { val: isLoading ? '…' : String(articles.length).padStart(2, '0'), label: 'Published Stories' },
                { val: isLoading ? '…' : totalReads.toLocaleString(), label: 'Total Reads' },
                { val: isLoading ? '…' : totalLikes.toLocaleString(), label: 'Reader Likes' },
                { val: isLoading ? '…' : totalSaves.toLocaleString(), label: 'Saved Clippings' }
              ].map((st, idx) => (
                <div
                  key={st.label}
                  className={`min-w-0 py-6 ${idx > 0 ? 'lg:border-l lg:pl-6' : ''} ${
                    idx % 2 === 1 ? 'border-l pl-4 sm:pl-5 lg:pl-6' : ''
                  } ${idx >= 2 ? 'border-t lg:border-t-0' : ''}`}
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  <div
                    className="font-np-display leading-none tracking-[-0.02em]"
                    style={{ fontSize: 'clamp(2rem, 5vw, 4.1rem)' }}
                  >
                    <CmykRegisterText delay={idx * 0.06}>{st.val}</CmykRegisterText>
                  </div>
                  <p className="mt-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
                    {st.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Newspaper Classification & Filter Desk */}
            <div className="mt-10 border p-4 sm:p-5" style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-elevated)' }}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Search input */}
                <div className="flex flex-1 items-center gap-2.5 border-b pb-2 lg:max-w-sm" style={{ borderColor: 'var(--np-rule-strong)' }}>
                  <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--np-ink-faint)' }} />
                  <input
                    type="text"
                    value={filters.query}
                    onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                    placeholder="Search headlines, authors, topics..."
                    className="w-full bg-transparent font-np-serif text-sm outline-none placeholder:italic"
                    style={{ color: 'var(--np-ink)' }}
                  />
                  {filters.query && (
                    <button
                      type="button"
                      onClick={() => setFilters({ ...filters, query: '' })}
                      aria-label="Clear search"
                      className="opacity-65 hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Year & Sort Selectors (Default: Latest) */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filters.year}
                    onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                    aria-label="Filter by year"
                    className="border px-3 py-1.5 font-np-mono text-[10px] uppercase tracking-[0.14em] outline-none"
                    style={{ borderColor: 'var(--np-rule-strong)', backgroundColor: 'var(--np-paper)', color: 'var(--np-ink)' }}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filters.sort}
                    onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                    aria-label="Sort dispatches"
                    className="border px-3 py-1.5 font-np-mono text-[10px] uppercase tracking-[0.14em] outline-none"
                    style={{ borderColor: 'var(--np-rule-strong)', backgroundColor: 'var(--np-paper)', color: 'var(--np-ink)' }}
                  >
                    <option value="Latest">Sort: Latest First</option>
                    <option value="Most Popular">Sort: Most Read</option>
                    <option value="Most Liked">Sort: Most Liked</option>
                    <option value="Quick Reads">Sort: Quick Reads</option>
                  </select>

                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => setFilters(initialFilters)}
                      className="inline-flex items-center gap-1 border border-[#E88CAB] px-2.5 py-1.5 font-np-mono text-[10px] uppercase tracking-[0.14em] text-[#E88CAB] transition hover:bg-[#E88CAB] hover:text-[#18191B]"
                    >
                      <X className="h-3 w-3" /> Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Category Tabs */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-3.5" style={{ borderColor: 'var(--np-rule)' }}>
                {BLOG_CATEGORIES.map((cat) => {
                  const active = filters.category === cat;
                  const plate = getPlateForCategory(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilters({ ...filters, category: cat })}
                      className="border px-2.5 py-1 font-np-mono text-[10px] uppercase tracking-[0.12em] transition"
                      style={{
                        borderColor: active ? plate.color : 'var(--np-rule)',
                        backgroundColor: active ? plate.color : 'transparent',
                        color: active ? '#18191B' : 'var(--np-ink-muted)',
                        fontWeight: active ? 600 : 400
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
                {filters.selectedTag && (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...filters, selectedTag: '' })}
                    className="ml-auto inline-flex items-center gap-1 border border-[#66C3E5] px-2 py-0.5 font-np-mono text-[10px] uppercase text-[#66C3E5]"
                  >
                    #{filters.selectedTag} <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Section Title Bar */}
            <div className="mt-10 flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--np-rule-strong)' }}>
              <h2 className="font-np-display text-3xl sm:text-4xl">
                {filters.category === 'All Stories'
                  ? 'Latest Dispatches'
                  : `${filters.category} Desk`}
              </h2>
              <span className="font-np-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
                Showing {filteredArticles.length} of {articles.length} ·{' '}
                {filters.sort === 'Latest' ? 'Newest First' : filters.sort}
              </span>
            </div>

            {/* ── LATEST BLOGS — 3-COLUMN ANIMATED NEWSPAPER BOXES ─────────── */}
            {isLoading ? (
              <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((s) => (
                  <div
                    key={s}
                    className="h-96 animate-pulse border"
                    style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)' }}
                  />
                ))}
              </div>
            ) : filteredArticles.length > 0 ? (
              <div className="mt-8 grid gap-x-7 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {filteredArticles.map((article, idx) => {
                  const plate = getPlateForCategory(article.category, idx);
                  const pgNum = pageNumberById.get(article.id) ?? idx + 1;
                  const pg = padPage(pgNum);
                  const motif =
                    plate.cardStyle === 'markup'
                      ? 'pencil'
                      : plate.cardStyle === 'leading'
                      ? 'leading'
                      : 'scissors';

                  return (
                    <article
                      key={article.id}
                      className="group flex h-full min-w-0 flex-col border-b pb-7 lg:border-b-0 lg:pb-0"
                      style={{ borderColor: 'var(--np-rule)' }}
                    >
                      <button
                        type="button"
                        onClick={() => openArticle(article)}
                        className="block w-full min-w-0 text-left focus:outline-none"
                      >
                        <HalftoneBox
                          src={article.image}
                          alt={article.title}
                          aspectClass="aspect-[16/10]"
                          motif={motif}
                          caption={`${article.date} · ${article.readingTime}`}
                        />

                        {/* Video-inspired cycling headline box treatment */}
                        {plate.cardStyle === 'markup' && (
                          <div className="mt-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-np-display text-3xl leading-none sm:text-[2.1rem]">
                                {article.category}
                              </span>
                              <span
                                className="inline-flex shrink-0 items-center gap-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                                style={{ color: 'var(--np-ink-muted)' }}
                              >
                                <span className="h-2.5 w-6" style={{ backgroundColor: '#E88CAB' }} />
                                Page {pg}
                              </span>
                            </div>
                            <div className="np-wavy-cyan mt-1" />
                          </div>
                        )}

                        {plate.cardStyle === 'leading' && (
                          <div className="mt-4">
                            <span className="block h-1.5 w-full bg-[#EAE06A]" />
                            <div className="my-2 flex items-center justify-between gap-2">
                              <span className="font-np-display text-3xl leading-none sm:text-[2.1rem]">
                                {article.category}
                              </span>
                              <span
                                className="inline-flex shrink-0 items-center gap-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                                style={{ color: 'var(--np-ink-muted)' }}
                              >
                                <span className="h-2.5 w-6 bg-[#EAE06A]" />
                                Page {pg}
                              </span>
                            </div>
                            <span className="block h-1.5 w-full bg-[#EAE06A]" />
                          </div>
                        )}

                        {plate.cardStyle === 'cutpaste' && (
                          <div className="mt-4 flex items-center justify-between gap-2">
                            <div className="inline-flex flex-wrap items-center gap-1">
                              <span
                                className="-rotate-2 px-2 py-0.5 font-np-display text-2xl leading-none text-[#18191B]"
                                style={{ backgroundColor: '#E6E2D6' }}
                              >
                                {article.category.split(' ')[0]}
                              </span>
                              <span className="np-cut-dashed px-1.5 py-0.5 font-np-mono text-[10px] uppercase">
                                in
                              </span>
                              <span
                                className="rotate-1 px-2 py-0.5 font-np-display text-2xl leading-none text-[#18191B]"
                                style={{ backgroundColor: '#EAE06A' }}
                              >
                                print
                              </span>
                            </div>
                            <span
                              className="inline-flex shrink-0 items-center gap-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                              style={{ color: 'var(--np-ink-muted)' }}
                            >
                              <span className="h-2.5 w-6 bg-[#E4DCF7]" />
                              Page {pg}
                            </span>
                          </div>
                        )}

                        {/* Story Headline with CMYK register effect */}
                        <h3 className="mt-4 break-words [overflow-wrap:anywhere] font-np-display text-[1.95rem] leading-[1.03] transition-colors group-hover:text-[#EAE06A] sm:text-[2.15rem]">
                          <CmykRegisterText delay={(idx % 3) * 0.05}>
                            {article.title}
                          </CmykRegisterText>
                        </h3>
                      </button>

                      {/* Excerpt with CMYK typesetting reveal */}
                      <div className="mt-3 flex-1">
                        <TypesetterText
                          text={article.excerpt}
                          dateline={formatDatelineCity(article.date)}
                          lines={3}
                          seed={article.id}
                          delay={(idx % 3) * 0.06}
                          className="font-np-serif text-[13.5px] leading-relaxed"
                        />
                      </div>

                      {/* Footer stats & Continued link */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--np-rule)' }}>
                        <div className="flex items-center gap-3 font-np-mono text-[10px]" style={{ color: 'var(--np-ink-faint)' }}>
                          <span className="inline-flex items-center gap-1" title="Reads">
                            <Eye className="h-3 w-3" /> {article.popular || 0}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Likes">
                            <Heart className="h-3 w-3" /> {article.likes || 0}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Saves">
                            <Bookmark className="h-3 w-3" /> {article.saves || 0}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openArticle(article)}
                          className="inline-flex items-center gap-1 font-np-serif text-xs italic underline underline-offset-4 transition hover:text-[#EAE06A]"
                          style={{ color: '#66C3E5' }}
                        >
                          Continued on page {pgNum} →
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-8 border border-dashed p-12 text-center" style={{ borderColor: 'var(--np-rule-strong)' }}>
                <p className="font-np-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Classified Notice
                </p>
                <h3 className="mt-2 font-np-display text-3xl">No dispatches matched your filter</h3>
                <p className="mt-2 font-np-serif text-sm italic" style={{ color: 'var(--np-ink-muted)' }}>
                  Adjust your search query or clear filters to read the full edition.
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(initialFilters)}
                  className="mt-5 border px-5 py-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em] transition hover:bg-[#EAE06A] hover:text-[#18191B]"
                  style={{ borderColor: 'var(--np-rule-strong)' }}
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* ── LOWER BROADSHEET 4-COLUMN FEATURES STRIP ─────────────────── */}
            <div
              id="newsroom-desk"
              className="mt-16 grid gap-6 border-t-2 pt-8 sm:grid-cols-2 lg:grid-cols-4"
              style={{ borderColor: 'var(--np-rule-strong)' }}
            >
              {/* Box 1: Next Edition Pitch */}
              <div className="flex min-w-0 flex-col justify-between border p-4" style={{ borderColor: 'var(--np-rule)' }}>
                <div>
                  <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
                    In the Next Edition
                  </p>
                  <div className="np-halftone-screen relative mt-3 flex h-32 items-center justify-center overflow-hidden border" style={{ borderColor: 'var(--np-rule)' }}>
                    <svg viewBox="0 0 120 120" className="h-24 w-24" style={{ color: 'var(--np-ink)' }}>
                      <circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
                      <circle cx="60" cy="60" r="24" fill="none" stroke="#EAE06A" strokeWidth="2" />
                      <line x1="60" y1="60" x2="60" y2="30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="60" y1="60" x2="82" y2="68" stroke="#66C3E5" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="60" cy="60" r="3.5" fill="currentColor" />
                    </svg>
                  </div>
                  <h4 className="mt-3 font-np-display text-2xl leading-tight">
                    Have a story from your avenue?
                  </h4>
                  <p className="mt-1.5 font-np-serif text-[13px] leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
                    Project recaps, photo essays, and reflections from every RACUCSC member are welcome.
                  </p>
                </div>
                <Link
                  to="/contact"
                  className="mt-4 inline-flex items-center gap-1 font-np-mono text-[10px] uppercase tracking-[0.14em] underline underline-offset-4 transition hover:text-[#EAE06A]"
                  style={{ color: '#66C3E5' }}
                >
                  Submit a Pitch <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {/* Box 2: Interactive Newsroom Puzzle */}
              <div className="min-w-0 border p-4" style={{ borderColor: 'var(--np-rule)' }}>
                <NewsroomPuzzle />
              </div>

              {/* Box 3: Topics / Tags Index */}
              <div className="flex min-w-0 flex-col justify-between border p-4" style={{ borderColor: 'var(--np-rule)' }}>
                <div>
                  <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
                    Topics Index
                  </p>
                  <div className="np-halftone-screen mt-3 flex h-16 items-center px-3 border" style={{ borderColor: 'var(--np-rule)' }}>
                    <span className="h-2 w-full bg-[#66C3E5]/80" />
                  </div>
                  <p className="mt-3 font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--np-ink-faint)' }}>
                    Filter by keyword
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {allTags.map((tag) => {
                      const active = filters.selectedTag === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setFilters((prev) => ({
                              ...prev,
                              selectedTag: active ? '' : tag
                            }));
                            document.getElementById('latest-dispatches')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="border px-2 py-0.5 font-np-mono text-[10px] transition"
                          style={{
                            borderColor: active ? '#66C3E5' : 'var(--np-rule)',
                            backgroundColor: active ? '#66C3E5' : 'transparent',
                            color: active ? '#18191B' : 'var(--np-ink-muted)'
                          }}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-4 font-np-serif text-[12px] italic" style={{ color: 'var(--np-ink-faint)' }}>
                  Click any tag to filter the dispatches desk.
                </p>
              </div>

              {/* Box 4: Print Dispatch Newsletter */}
              <div
                className="flex min-w-0 flex-col justify-between border p-4"
                style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-elevated)' }}
              >
                <div>
                  <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
                    Print Dispatch
                  </p>
                  <div
                    className="np-halftone-screen mt-3 flex h-24 items-center justify-center border"
                    style={{ borderColor: 'var(--np-rule)' }}
                  >
                    <div
                      className="h-14 w-14 rounded-full"
                      style={{
                        background: 'radial-gradient(circle, #EAE06A 0%, rgba(234,224,106,0.22) 55%, transparent 72%)'
                      }}
                    />
                  </div>
                  <h4 className="mt-3 font-np-display text-2xl leading-tight">
                    Receive fresh editions
                  </h4>
                  <p className="mt-1 font-np-serif text-[13px] leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
                    Alerts when a new RACUCSC story rolls off the press.
                  </p>
                </div>

                <form onSubmit={handleSubscribe} className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: 'var(--np-rule-strong)' }}>
                    <Mail className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@ucsc.cmb.ac.lk"
                      className="w-full bg-transparent font-np-mono text-[11px] outline-none placeholder:opacity-50"
                      style={{ color: 'var(--np-ink)' }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="inline-flex w-full items-center justify-center gap-1.5 border py-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em] transition hover:bg-[#EAE06A] hover:text-[#18191B] disabled:opacity-60"
                    style={{
                      borderColor: 'var(--np-rule-strong)',
                      backgroundColor: subscribed ? '#8EC5A2' : 'var(--np-slab-bg)',
                      color: '#18191B'
                    }}
                  >
                    {subscribed ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Subscribed
                      </>
                    ) : subscribing ? (
                      'Saving...'
                    ) : (
                      'Subscribe to Edition'
                    )}
                  </button>
                  {subscribeMsg && (
                    <p
                      className="font-np-mono text-[10px]"
                      style={{ color: subscribed ? '#3B7A57' : '#C2415B' }}
                    >
                      {subscribeMsg}
                    </p>
                  )}
                </form>
              </div>
            </div>

            <NewspaperColophon />
              </section>
            }
          />
        </main>
      </PressStage>

      <ContentsDrawer articles={latestArticles} />
      <PressBottomDock />
    </div>
  );
}
