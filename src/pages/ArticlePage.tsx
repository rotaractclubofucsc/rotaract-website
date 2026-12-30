import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Facebook,
  Heart,
  Linkedin,
  Share2
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Navigate, useParams } from 'react-router-dom';
import {
  fetchArticlesFromSupabase,
  getArticles,
  getCachedSupabaseArticles,
  incrementArticleStat,
  sortArticlesLatest,
  type Article
} from '../lib/blogData';
import { isSupabaseConfigured } from '../lib/supabase';
import { SimpleArticleBody, renderInlineFormatting } from '../components/blog/SimpleArticleBody';
import { useNewspaper } from '../components/newspaper/NewspaperContext';
import { PressStage } from '../components/newspaper/PressStage';
import { PrintingPressIntro } from '../components/newspaper/PrintingPressIntro';
import {
  CmykRegisterText,
  CropMarks,
  HalftoneBox,
  RegistrationBar,
  ScissorsCutDivider
} from '../components/newspaper/NewspaperEffects';
import {
  ContentsDrawer,
  NewspaperColophon,
  NewspaperTopNav,
  PressBottomDock
} from '../components/newspaper/NewspaperChrome';
import {
  formatDatelineCity,
  getPlateForCategory,
  padPage
} from '../components/newspaper/newspaperTheme';
import '../styles/newspaper.css';

const USER_LIKED_KEY = 'rotaract_user_liked_articles';
const USER_SAVED_KEY = 'rotaract_user_saved_articles';
const SESSION_VIEWED_KEY = 'rotaract_viewed_articles';

function readIdList(storage: Storage, key: string): string[] {
  try {
    const raw = storage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeIdList(storage: Storage, key: string, ids: string[]): void {
  try {
    storage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

const LEADING_OPTIONS = [
  { label: 'Tight', value: 1.58 },
  { label: 'Standard', value: 1.85 },
  { label: 'Open', value: 2.12 }
];

export function ArticlePage() {
  const { id } = useParams<{ id: string }>();
  const {
    edition,
    motionEnabled,
    setDockState,
    navigateWithPress,
    returnToBlogList
  } = useNewspaper();

  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [viewCount, setViewCount] = useState(0);
  const [saveCount, setSaveCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [plateMode, setPlateMode] = useState<'color' | 'halftone'>('halftone');
  const [leading, setLeading] = useState<number>(1.85);

  const heroHeaderRef = useRef<HTMLDivElement>(null);
  const pullSurfaceRef = useRef<HTMLDivElement>(null);
  const rewindBarRef = useRef<HTMLDivElement>(null);
  const rewindLabelRef = useRef<HTMLSpanElement>(null);
  const rewindTriggeredRef = useRef(false);

  const initialCached = isSupabaseConfigured ? getCachedSupabaseArticles() : getArticles();
  const [articlesList, setArticlesList] = useState<Article[]>(() => initialCached ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isSupabaseConfigured && initialCached === null
  );

  useEffect(() => {
    let active = true;
    const syncArticles = () => {
      if (!isSupabaseConfigured) {
        setArticlesList(getArticles());
        setIsLoading(false);
        return;
      }

      const cached = getCachedSupabaseArticles();
      const hasCachedMatch = Boolean(id && cached?.some((item) => item.id === id));
      if (cached !== null && hasCachedMatch) {
        setArticlesList(cached);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      void fetchArticlesFromSupabase().then((rows) => {
        if (!active) return;
        if (rows !== null) {
          setArticlesList(rows.filter((item) => item.visibility !== 'private'));
        } else {
          setArticlesList(getArticles());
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
  }, [id]);

  // Canonical latest-first ordering matching BlogPage page numbers
  const orderedArticles = useMemo(() => sortArticlesLatest(articlesList), [articlesList]);
  const articleIndex = orderedArticles.findIndex((item) => item.id === id);
  const article: Article | undefined = orderedArticles[articleIndex];

  // Scroll-linked leading bars around subtitle
  const { scrollYProgress: pageScroll } = useScroll();
  const leadBarScale = useTransform(pageScroll, [0, 0.22], [0.55, 1]);

  // Sync visitor's like/save flags & counts; increment view count once per session
  useEffect(() => {
    if (!article) return;

    const likedIds = readIdList(localStorage, USER_LIKED_KEY);
    const savedIds = readIdList(localStorage, USER_SAVED_KEY);
    setLiked(likedIds.includes(article.id));
    setBookmarked(savedIds.includes(article.id));
    setLikeCount(article.likes || 0);
    setSaveCount(article.saves || 0);
    setViewCount(article.popular || 0);
    window.scrollTo({ top: 0, behavior: 'auto' });

    const viewedIds = readIdList(sessionStorage, SESSION_VIEWED_KEY);
    if (!viewedIds.includes(article.id)) {
      writeIdList(sessionStorage, SESSION_VIEWED_KEY, [...viewedIds, article.id]);
      setViewCount((prev) => prev + 1);
      void incrementArticleStat(article.id, 'views', 1).then((updated) => {
        if (updated) {
          setViewCount(updated.popular);
          setLikeCount(updated.likes);
          setSaveCount(updated.saves);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, article?.id]);

  // Scroll-up-at-top rewind back to exact Blog List position
  useEffect(() => {
    const THRESHOLD = 190;
    const GUARD_MS = 650;
    const mountTime = performance.now();
    let pull = 0;
    let decayTimer: number | null = null;
    let touchStartY: number | null = null;
    rewindTriggeredRef.current = false;

    const applyPullVisual = (amount: number) => {
      const ratio = Math.max(0, Math.min(1, amount / THRESHOLD));
      const surface = pullSurfaceRef.current;
      const bar = rewindBarRef.current;
      const label = rewindLabelRef.current;

      if (surface) {
        if (ratio > 0.005) {
          surface.style.transform = `translate3d(0, ${(ratio * 42).toFixed(1)}px, 0)`;
          surface.style.transition = 'none';
        } else {
          surface.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
          surface.style.transform = '';
        }
      }
      if (bar) {
        bar.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      if (label) {
        label.textContent =
          ratio > 0.15
            ? `Release to return · ${Math.round(ratio * 100)}%`
            : 'Scroll up at top to return to Blog List';
      }
    };

    const scheduleDecay = () => {
      if (decayTimer !== null) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => {
        pull = 0;
        applyPullVisual(0);
      }, 280);
    };

    const triggerReturn = () => {
      if (rewindTriggeredRef.current) return;
      rewindTriggeredRef.current = true;
      pull = 0;
      applyPullVisual(0);
      returnToBlogList();
    };

    const onWheel = (e: WheelEvent) => {
      if (rewindTriggeredRef.current) return;
      if (performance.now() - mountTime < GUARD_MS) return;

      if (e.deltaY > 0) {
        if (pull > 0) {
          pull = Math.max(0, pull - Math.abs(e.deltaY) * 1.4);
          applyPullVisual(pull);
        }
        return;
      }

      if (window.scrollY <= 2 && e.deltaY < 0) {
        pull = Math.min(THRESHOLD, pull + Math.min(90, Math.abs(e.deltaY) * 0.85));
        applyPullVisual(pull);
        scheduleDecay();
        if (pull >= THRESHOLD) {
          triggerReturn();
        }
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY <= 2 && e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      } else {
        touchStartY = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (rewindTriggeredRef.current || touchStartY === null) return;
      if (performance.now() - mountTime < GUARD_MS) return;
      if (window.scrollY > 2) {
        touchStartY = null;
        return;
      }
      const dy = e.touches[0].clientY - touchStartY;
      if (dy > 0) {
        pull = Math.min(THRESHOLD, dy * 1.15);
        applyPullVisual(pull);
        if (pull >= THRESHOLD) {
          touchStartY = null;
          triggerReturn();
        }
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      if (pull > 0 && !rewindTriggeredRef.current) {
        pull = 0;
        applyPullVisual(0);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      if (decayTimer !== null) window.clearTimeout(decayTimer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      applyPullVisual(0);
    };
  }, [id, returnToBlogList]);

  // Live reading progress in bottom Press Dock
  useEffect(() => {
    if (!article) return;
    const pg = padPage(articleIndex + 1);
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / max));
      setDockState({
        pageLabel: `Page ${pg} · ${article.category}`,
        statusText: `${Math.round(pct * 100)}% read`,
        progress: pct
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [article, articleIndex, setDockState]);

  if (isLoading && !article) {
    return (
      <div
        data-edition={edition}
        className="np-root flex min-h-screen items-center justify-center"
        style={{ backgroundColor: 'var(--np-desk)', color: 'var(--np-ink)' }}
      >
        <div className="border px-8 py-6 text-center" style={{ borderColor: 'var(--np-rule-strong)', backgroundColor: 'var(--np-paper)' }}>
          <p className="font-np-mono text-[10px] uppercase tracking-[0.24em]" style={{ color: 'var(--np-ink-faint)' }}>
            Setting type...
          </p>
          <p className="mt-2 font-np-display text-3xl">The UCSC Blog</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return <Navigate to="/blog" replace />;
  }

  const pageNumber = articleIndex + 1;
  const pg = padPage(pageNumber);
  const plate = getPlateForCategory(article.category, articleIndex);

  const prevArticle =
    orderedArticles[(articleIndex - 1 + orderedArticles.length) % orderedArticles.length];
  const nextArticle = orderedArticles[(articleIndex + 1) % orderedArticles.length];
  const prevPage = ((articleIndex - 1 + orderedArticles.length) % orderedArticles.length) + 1;
  const nextPage = ((articleIndex + 1) % orderedArticles.length) + 1;

  const relatedArticles = orderedArticles
    .filter((item) => item.id !== article.id)
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
    .slice(0, 2);

  const openStory = (target: Article, targetPage: number, direction: 'forward' | 'backward' = 'forward') => {
    const targetPlate = getPlateForCategory(target.category, targetPage - 1);
    navigateWithPress(`/blog/${target.id}`, {
      title: target.title,
      pageLabel: `Page ${padPage(targetPage)} · ${target.category}`,
      plateColor: targetPlate.color,
      direction
    });
  };

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleLike = () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));

    const currentIds = readIdList(localStorage, USER_LIKED_KEY);
    const nextIds = nextLiked
      ? Array.from(new Set([...currentIds, article.id]))
      : currentIds.filter((item) => item !== article.id);
    writeIdList(localStorage, USER_LIKED_KEY, nextIds);

    void incrementArticleStat(article.id, 'likes', nextLiked ? 1 : -1).then((updated) => {
      if (updated) {
        setLikeCount(updated.likes);
        setViewCount(updated.popular);
        setSaveCount(updated.saves);
      }
    });
  };

  const handleSave = () => {
    const nextSaved = !bookmarked;
    setBookmarked(nextSaved);
    setSaveCount((prev) => Math.max(0, prev + (nextSaved ? 1 : -1)));

    const currentIds = readIdList(localStorage, USER_SAVED_KEY);
    const nextIds = nextSaved
      ? Array.from(new Set([...currentIds, article.id]))
      : currentIds.filter((item) => item !== article.id);
    writeIdList(localStorage, USER_SAVED_KEY, nextIds);

    void incrementArticleStat(article.id, 'saves', nextSaved ? 1 : -1).then((updated) => {
      if (updated) {
        setSaveCount(updated.saves);
        setViewCount(updated.popular);
        setLikeCount(updated.likes);
      }
    });
  };

  return (
    <div
      data-edition={edition}
      className="np-root min-h-screen overflow-x-clip transition-colors duration-300"
      style={{ backgroundColor: 'var(--np-desk)', color: 'var(--np-ink)' }}
    >
      <PrintingPressIntro />
      <NewspaperTopNav />

      <PressStage mode="article" pullElementRef={pullSurfaceRef}>
        <main className="mx-auto max-w-[1220px] px-2.5 pb-12 pt-3 sm:px-6 sm:pt-5">
          {/* Subtle Top Rewind-to-Blog-List Seam */}
          <div className="np-no-print mb-2">
            <button
              type="button"
              onClick={returnToBlogList}
              className="np-rewind-pill relative flex w-full items-center justify-between overflow-hidden border px-4 py-2 font-np-mono text-[10px] uppercase tracking-[0.16em] transition hover:text-[#EAE06A]"
            >
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-3 w-3" /> Back to Blog List
              </span>
              <span ref={rewindLabelRef} className="opacity-75">
                <span className="sm:hidden">Pull down</span>
                <span className="hidden sm:inline">Scroll up at top to return to Blog List</span>
              </span>
              <div
                ref={rewindBarRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#EAE06A]"
                style={{ transform: 'scaleX(0)' }}
              />
            </button>
          </div>

          <article
            className="np-paper-grain relative w-full min-w-0 border px-4 pb-10 pt-5 sm:px-10 sm:pt-8 md:px-12"
            style={{ borderColor: 'var(--np-rule)' }}
          >
            <CropMarks />

            {/* Top Registration Bar */}
            <RegistrationBar
              activeKey={plate.key}
              onSelect={() => returnToBlogList()}
            />

            {/* Folio Line */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pb-4 font-np-mono text-[11px]" style={{ color: 'var(--np-ink-muted)' }}>
              <button
                type="button"
                onClick={returnToBlogList}
                className="font-np-display text-2xl leading-none transition hover:text-[#EAE06A]"
                style={{ color: 'var(--np-ink)' }}
              >
                The UCSC Blog
              </button>
              <span className="uppercase tracking-[0.14em]">
                Page {pg} · {article.category}
              </span>
              <button
                type="button"
                onClick={() =>
                  navigateWithPress('/blog', {
                    title: 'The UCSC Blog',
                    pageLabel: 'Page 1 · Front Page',
                    plateColor: '#E8E3D5',
                    direction: 'backward'
                  })
                }
                className="inline-flex items-center gap-1 underline underline-offset-4 transition hover:text-[#EAE06A]"
                style={{ color: '#66C3E5' }}
              >
                <ArrowLeft className="h-3 w-3" /> Front page
              </button>
            </div>

          {/* Full-Width Colored Plate Ribbon */}
          <div
            className="px-4 py-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#18191B] sm:text-[11px]"
            style={{ backgroundColor: plate.color }}
          >
            Page {pg} · RACUCSC Edition · {article.category} · {article.readingTime}
          </div>

          {/* Monumental Article Headline */}
          <div ref={heroHeaderRef} className="mt-7 sm:mt-10">
            <h1
              className="break-words [overflow-wrap:anywhere] font-np-display leading-[0.94] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 5.8rem)' }}
            >
              <CmykRegisterText>{article.title}</CmykRegisterText>
            </h1>

            {/* Scroll-synced expanding leading bars surrounding subtitle */}
            {article.subtitle && (
              <div className="mt-6">
                <motion.div
                  aria-hidden="true"
                  className="h-2.5 w-full sm:h-3"
                  style={{
                    backgroundColor: plate.color,
                    transformOrigin: 'left center',
                    scaleX: motionEnabled ? leadBarScale : 1
                  }}
                />
                <p
                  className="py-4 font-np-display leading-[1.08] sm:py-5"
                  style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.75rem)' }}
                >
                  <CmykRegisterText mode="scroll">{article.subtitle}</CmykRegisterText>
                </p>
                <motion.div
                  aria-hidden="true"
                  className="h-2.5 w-full sm:h-3"
                  style={{
                    backgroundColor: plate.color,
                    transformOrigin: 'right center',
                    scaleX: motionEnabled ? leadBarScale : 1
                  }}
                />
              </div>
            )}
          </div>

          {/* Framed Cover & Byline/Summary Dispatch Sidebar */}
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Left: Cover Plate */}
            <div className="min-w-0 lg:col-span-8">
              <div className="mb-2 flex items-center justify-between font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--np-ink-faint)' }}>
                <span>{formatDatelineCity(article.date)}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPlateMode('halftone')}
                    className="border px-2 py-0.5 transition"
                    style={{
                      borderColor: plateMode === 'halftone' ? plate.color : 'var(--np-rule)',
                      backgroundColor: plateMode === 'halftone' ? plate.color : 'transparent',
                      color: plateMode === 'halftone' ? '#18191B' : 'var(--np-ink-muted)'
                    }}
                  >
                    Halftone
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlateMode('color')}
                    className="border px-2 py-0.5 transition"
                    style={{
                      borderColor: plateMode === 'color' ? plate.color : 'var(--np-rule)',
                      backgroundColor: plateMode === 'color' ? plate.color : 'transparent',
                      color: plateMode === 'color' ? '#18191B' : 'var(--np-ink-muted)'
                    }}
                  >
                    Full Color
                  </button>
                </div>
              </div>

              <HalftoneBox
                src={article.image}
                alt={article.title}
                aspectClass="aspect-[16/10]"
                forceColor={plateMode === 'color'}
                caption={article.imageCaption || article.title}
              />
            </div>

            {/* Right: Stacked Byline & At-a-Glance boxes */}
            <aside className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-4">
              {/* Top box: Author & Date */}
              <div className="border p-5" style={{ borderColor: 'var(--np-rule)' }}>
                <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Byline &amp; Desk
                </p>
                <div className="mt-3.5 flex items-center gap-3">
                  <img
                    src={article.authorDetails.avatar}
                    alt={article.authorDetails.name}
                    className="h-12 w-12 shrink-0 border object-cover"
                    style={{ borderColor: 'var(--np-rule-strong)' }}
                    onError={(e) => {
                      e.currentTarget.src = '/Logo-White-1.png';
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-np-serif text-base font-semibold">
                      {article.authorDetails.name}
                    </p>
                    <p className="truncate font-np-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: 'var(--np-ink-muted)' }}>
                      {article.authorDetails.role}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 font-np-mono text-[10px] uppercase tracking-[0.12em]" style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-faint)' }}>
                  <span>{article.date}</span>
                  <span>·</span>
                  <span>{article.readingTime}</span>
                </div>
              </div>

              {/* Bottom inverted slab: At a Glance + Quick Actions */}
              <div
                className="flex flex-1 flex-col justify-between p-5"
                style={{ backgroundColor: 'var(--np-slab-bg)', color: 'var(--np-slab-ink)' }}
              >
                <div>
                  <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em] opacity-70">
                    Summary Lead
                  </p>
                  <p className="mt-2.5 font-np-serif text-[15px] leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-current/20 pt-3.5">
                  <button
                    type="button"
                    onClick={handleLike}
                    className="inline-flex items-center gap-1.5 border border-current/35 px-3 py-1 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition hover:opacity-80"
                    style={liked ? { backgroundColor: '#E88CAB', borderColor: '#E88CAB', color: '#18191B' } : undefined}
                  >
                    <Heart className={`h-3 w-3 ${liked ? 'fill-current' : ''}`} />
                    {likeCount}
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 border border-current/35 px-3 py-1 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition hover:opacity-80"
                    style={bookmarked ? { backgroundColor: '#EAE06A', borderColor: '#EAE06A', color: '#18191B' } : undefined}
                  >
                    <Bookmark className={`h-3 w-3 ${bookmarked ? 'fill-current' : ''}`} />
                    {saveCount}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="ml-auto inline-flex items-center gap-1.5 border border-current/35 px-3 py-1 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition hover:opacity-80"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Share2 className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* ── CLEAN, SIMPLE NEWSPAPER READING BODY ──────────────────────── */}
          <div className="mt-12 border-t pt-8 sm:mt-14" style={{ borderColor: 'var(--np-rule-strong)' }}>
            {/* Subtle "Leading Desk" line-spacing control (inspired by video's Pull the leads) */}
            <div className="mx-auto mb-8 flex max-w-[700px] flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--np-rule)' }}>
              <span className="font-np-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                The Reading Column · Pull the Leads
              </span>
              <div className="flex items-center gap-1">
                {LEADING_OPTIONS.map((opt) => {
                  const active = leading === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setLeading(opt.value)}
                      className="border px-2.5 py-0.5 font-np-mono text-[10px] uppercase tracking-[0.12em] transition"
                      style={{
                        borderColor: active ? plate.color : 'var(--np-rule)',
                        backgroundColor: active ? plate.color : 'transparent',
                        color: active ? '#18191B' : 'var(--np-ink-muted)',
                        fontWeight: active ? 600 : 400
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean single-column readable newspaper prose */}
            <div className="mx-auto max-w-[700px]">
              {article.body ? (
                <SimpleArticleBody
                  content={article.body}
                  variant="newspaper"
                  lineHeight={leading}
                />
              ) : article.sections && article.sections.length > 0 ? (
                <div
                  className="space-y-7 font-np-serif text-[1.08rem] sm:text-[1.18rem]"
                  style={{ lineHeight: leading }}
                >
                  {article.sections.map((section, idx) => (
                    <section key={idx} className="space-y-4">
                      {section.heading && (
                        <h2
                          className="border-t pt-5 font-np-display text-3xl sm:text-4xl"
                          style={{ borderColor: 'var(--np-rule)' }}
                        >
                          {section.heading}
                        </h2>
                      )}
                      {section.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className={idx === 0 && pIdx === 0 ? 'np-dropcap' : ''}>
                          {renderInlineFormatting(p, true)}
                        </p>
                      ))}
                      {section.bulletPoints && section.bulletPoints.length > 0 && (
                        <ul className="space-y-2 pl-6" style={{ listStyleType: 'square', color: 'var(--np-ink-muted)' }}>
                          {section.bulletPoints.map((b, bIdx) => (
                            <li key={bIdx}>{renderInlineFormatting(b, true)}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              ) : (
                <div
                  className="space-y-5 font-np-serif text-[1.08rem] sm:text-[1.18rem]"
                  style={{ lineHeight: leading }}
                >
                  {article.content.map((p, idx) => (
                    <p key={idx} className={idx === 0 ? 'np-dropcap' : ''}>
                      {renderInlineFormatting(p, true)}
                    </p>
                  ))}
                </div>
              )}

              {/* End mark + Tags */}
              <div className="mt-10 flex items-center gap-3 font-np-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: 'var(--np-ink-faint)' }}>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
                <span>■ End of Dispatch · RACUCSC</span>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                {article.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      navigateWithPress('/blog', {
                        title: 'The UCSC Blog',
                        pageLabel: 'Page 1 · Front Page',
                        plateColor: '#E8E3D5'
                      })
                    }
                    className="border px-2.5 py-1 font-np-mono text-[10px] uppercase tracking-[0.12em] transition hover:border-[#66C3E5] hover:text-[#66C3E5]"
                    style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-muted)' }}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── OVERSIZED METRICS STRIP (like 12 | +3 | = 15) ─────────────── */}
          <div className="mt-14">
            <div className="h-2.5 w-full" style={{ backgroundColor: plate.color }} />
            <div className="grid grid-cols-3 border-b" style={{ borderColor: 'var(--np-rule-strong)' }}>
              {[
                { num: viewCount.toLocaleString(), label: 'Reads on File' },
                { num: likeCount.toLocaleString(), label: 'Reader Likes' },
                { num: saveCount.toLocaleString(), label: 'Clippings Saved' }
              ].map((m, idx) => (
                <div
                  key={m.label}
                  className={`min-w-0 py-6 ${idx > 0 ? 'border-l pl-3 sm:pl-6' : ''}`}
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  <div
                    className="font-np-display leading-none"
                    style={{ fontSize: 'clamp(1.75rem, 5.2vw, 4.2rem)' }}
                  >
                    <CmykRegisterText mode="scroll">{m.num}</CmykRegisterText>
                  </div>
                  <p className="mt-2 font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--np-ink-faint)' }}>
                    {m.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Reaction & Share Controls */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border p-4 sm:p-5" style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-elevated)' }}>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLike}
                  className="inline-flex items-center gap-2 border px-4 py-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition"
                  style={{
                    borderColor: liked ? '#E88CAB' : 'var(--np-rule-strong)',
                    backgroundColor: liked ? '#E88CAB' : 'transparent',
                    color: liked ? '#18191B' : 'var(--np-ink)'
                  }}
                >
                  <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                  {liked ? 'Liked' : 'Like'} ({likeCount})
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 border px-4 py-2 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition"
                  style={{
                    borderColor: bookmarked ? '#EAE06A' : 'var(--np-rule-strong)',
                    backgroundColor: bookmarked ? '#EAE06A' : 'transparent',
                    color: bookmarked ? '#18191B' : 'var(--np-ink)'
                  }}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                  {bookmarked ? 'Saved' : 'Save'} ({saveCount})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-np-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Share:
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy link"
                  className="border p-2 transition hover:bg-[#EAE06A] hover:text-[#18191B]"
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on LinkedIn"
                  className="border p-2 transition hover:bg-[#66C3E5] hover:text-[#18191B]"
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  <Linkedin className="h-3.5 w-3.5" />
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on Facebook"
                  className="border p-2 transition hover:bg-[#66C3E5] hover:text-[#18191B]"
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  <Facebook className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Prev / Next Navigation Links */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 font-np-mono text-[11px]" style={{ color: '#66C3E5' }}>
            <button
              type="button"
              onClick={() => openStory(prevArticle, prevPage, 'backward')}
              className="inline-flex items-center gap-1.5 underline underline-offset-4 transition hover:text-[#EAE06A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Page {padPage(prevPage)}: {prevArticle.category}
            </button>
            <button
              type="button"
              onClick={() => openStory(nextArticle, nextPage, 'forward')}
              className="inline-flex items-center gap-1.5 underline underline-offset-4 transition hover:text-[#EAE06A]"
            >
              Page {padPage(nextPage)}: {nextArticle.category} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* ── SCROLL-SCRUBBED ANIMATED SCISSORS CUT DIVIDER ─────────────── */}
          <ScissorsCutDivider rightLabel={`Page ${padPage(nextPage)} · ${nextArticle.category}`} />

          {/* Next Story Cut-and-Paste Broadsheet Teaser */}
          {nextArticle && nextArticle.id !== article.id && (
            <button
              type="button"
              onClick={() => openStory(nextArticle, nextPage)}
              className="group block w-full border p-6 text-left transition sm:p-10"
              style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-elevated)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 font-np-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                <span>Next on Press · Page {padPage(nextPage)}</span>
                <span>{nextArticle.readingTime} →</span>
              </div>

              <div className="inline-flex flex-wrap items-center gap-2 sm:gap-3">
                <span
                  className="-rotate-1 px-3 py-1 font-np-display leading-none text-[#18191B] sm:px-5 sm:py-2"
                  style={{ backgroundColor: '#E6E2D6', fontSize: 'clamp(2.2rem, 6.2vw, 4.5rem)' }}
                >
                  Read
                </span>
                <span
                  className="np-cut-dashed px-2.5 py-1 font-np-mono text-xs uppercase tracking-[0.18em]"
                >
                  next
                </span>
                <span
                  className="rotate-1 px-3 py-1 font-np-display leading-none text-[#18191B] sm:px-5 sm:py-2"
                  style={{ backgroundColor: '#EAE06A', fontSize: 'clamp(2.2rem, 6.2vw, 4.5rem)' }}
                >
                  story
                </span>
              </div>

              <h3 className="mt-5 break-words [overflow-wrap:anywhere] font-np-display text-3xl leading-[1.03] transition-colors group-hover:text-[#EAE06A] sm:text-5xl">
                {nextArticle.title}
              </h3>
              <p className="mt-2.5 max-w-2xl font-np-serif text-sm leading-relaxed sm:text-base" style={{ color: 'var(--np-ink-muted)' }}>
                {nextArticle.excerpt}
              </p>
            </button>
          )}

          {/* Related Stories (2 Newspaper Columns) */}
          {relatedArticles.length > 0 && (
            <section className="mt-14 border-t pt-8" style={{ borderColor: 'var(--np-rule-strong)' }}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-np-display text-3xl sm:text-4xl">More from the Gazette</h2>
                <button
                  type="button"
                  onClick={returnToBlogList}
                  className="font-np-mono text-[10px] uppercase tracking-[0.16em] underline underline-offset-4 transition hover:text-[#EAE06A]"
                  style={{ color: '#66C3E5' }}
                >
                  All Stories →
                </button>
              </div>

              <div className="mt-6 grid gap-7 md:grid-cols-2">
                {relatedArticles.map((item, idx) => {
                  const targetIdx = orderedArticles.findIndex((a) => a.id === item.id);
                  const targetPg = targetIdx >= 0 ? targetIdx + 1 : idx + 1;
                  const targetPlate = getPlateForCategory(item.category, idx);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openStory(item, targetPg)}
                      className="group flex min-w-0 flex-col justify-between border p-5 text-left transition hover:border-[#EAE06A]"
                      style={{ borderColor: 'var(--np-rule)' }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2 py-0.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#18191B]"
                            style={{ backgroundColor: targetPlate.color }}
                          >
                            {item.category}
                          </span>
                          <span className="font-np-mono text-[10px]" style={{ color: 'var(--np-ink-faint)' }}>
                            Page {padPage(targetPg)} · {item.readingTime}
                          </span>
                        </div>
                        <h3 className="mt-3 break-words [overflow-wrap:anywhere] font-np-display text-3xl leading-[1.05] group-hover:text-[#EAE06A]">
                          {item.title}
                        </h3>
                        <p className="mt-2 font-np-serif text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--np-ink-muted)' }}>
                          {item.excerpt}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 font-np-serif text-xs italic underline underline-offset-4" style={{ color: '#66C3E5' }}>
                        Continued on page {targetPg} →
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <NewspaperColophon />
          </article>
        </main>
      </PressStage>

      <ContentsDrawer articles={orderedArticles} />
      <PressBottomDock />
    </div>
  );
}
