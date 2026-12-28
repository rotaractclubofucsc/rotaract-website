import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Clock3,
  Copy,
  Eye,
  Facebook,
  Heart,
  Linkedin,
  Share2,
  Tag
} from 'lucide-react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  getArticles,
  getCachedSupabaseArticles,
  fetchArticlesFromSupabase,
  incrementArticleStat,
  Article
} from '../lib/blogData';
import { isSupabaseConfigured } from '../lib/supabase';
import { Reveal } from '../components/ui/Reveal';
import { SimpleArticleBody, renderInlineFormatting } from '../components/blog/SimpleArticleBody';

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

export function ArticlePage() {
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [viewCount, setViewCount] = useState(0);
  const [saveCount, setSaveCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);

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

  // Find the requested article
  const articleIndex = articlesList.findIndex((item) => item.id === id);
  const article: Article | undefined = articlesList[articleIndex];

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
    window.scrollTo({ top: 0, behavior: 'smooth' });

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

  // Scroll Progress Tracking for top progress bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Wait for Supabase fetch before deciding the story doesn't exist
  if (isLoading && !article) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0A0606] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#C5A047]/25 border-t-[#C5A047]" />
          <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
            Loading story...
          </p>
        </div>
      </main>
    );
  }

  // If article not found after loading, redirect to blog
  if (!article) {
    return <Navigate to="/blog" replace />;
  }

  // Related articles (same category or next ones)
  const relatedArticles = articlesList.filter((item) => item.id !== article.id)
    .sort((a, b) => (a.category === article.category ? -1 : 1))
    .slice(0, 2);

  // Previous and Next article navigation
  const prevArticle =
    articlesList[(articleIndex - 1 + articlesList.length) % articlesList.length];
  const nextArticle = articlesList[(articleIndex + 1) % articlesList.length];

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleLike = () => {
    if (!article) return;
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
    if (!article) return;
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
    <main className="min-h-screen bg-[#ECECE8] text-ink selection:bg-[#C5A047] selection:text-black dark:bg-[#0A0606] dark:text-white">
      {/* ── TOP READING PROGRESS BAR ──────────────────────────────── */}
      <motion.div
        className="fixed top-0 left-0 right-0 z-50 h-1 origin-left bg-gradient-to-r from-[#0A2472] via-[#C5A047] to-[#E4CC7F]"
        style={{ scaleX }}
      />

      <article className="overflow-hidden">
        {/* ── CINEMATIC ARTICLE HERO ───────────────────────────────── */}
        <section className="relative isolate min-h-[580px] overflow-hidden px-6 pb-20 pt-24 md:min-h-[640px] md:pb-28 md:pt-32">
          {/* Background Artwork with Gradient Overlay matching ProjectDetailPage */}
          <img
            src={article.image}
            alt={article.title}
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#ECECE8] via-transparent to-ink/40 dark:from-[#0A0606]" />

          {/* Ambient Lighting Orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 top-20 -z-10 h-96 w-96 rounded-full bg-[#C5A047]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 bottom-10 -z-10 h-80 w-80 rounded-full bg-[#0A2472]/30 blur-3xl"
          />

          <div className="mx-auto max-w-4xl">
            {/* Top Navigation Row: Back Link & Breadcrumbs */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link
                to="/blog"
                className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-colors hover:border-[#C5A047] hover:text-[#C5A047]"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                Back to Journal
              </Link>

              <nav className="hidden items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/60 sm:flex">
                <Link to="/" className="transition hover:text-white">
                  Home
                </Link>
                <span>/</span>
                <Link to="/blog" className="transition hover:text-white">
                  Blog
                </Link>
                <span>/</span>
                <span className="text-[#C5A047]">{article.category}</span>
              </nav>
            </div>

            {/* Title & Metadata */}
            <Reveal className="mt-12 sm:mt-16">
              {/* Category, Read Time, Views */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-white/70">
                <span className="rounded-full border border-[#C5A047]/40 bg-[#C5A047]/15 px-3 py-1 text-[#C5A047] backdrop-blur-sm">
                  {article.category}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5 text-[#C5A047]" /> {article.readingTime}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#C5A047]" /> {article.date}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-[#C5A047]" /> {viewCount} Reads
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-[#C5A047]" /> {likeCount} Likes
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Bookmark className="h-3.5 w-3.5 text-[#C5A047]" /> {saveCount} Saves
                </span>
              </div>

              {/* Grand Article Title */}
              <h1 className="mt-6 break-words [overflow-wrap:anywhere] font-cormorant text-4xl font-light uppercase leading-[1.08] tracking-[0.04em] text-white sm:text-5xl md:text-6xl">
                {article.title}
              </h1>

              {/* Subtitle / Lede */}
              {article.subtitle && (
                <p className="mt-5 max-w-2xl break-words [overflow-wrap:anywhere] text-base leading-relaxed text-white/75 sm:text-lg">
                  {article.subtitle}
                </p>
              )}

              {/* Author & Action Bar */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src={article.authorDetails.avatar}
                    alt={article.authorDetails.name}
                    className="h-12 w-12 rounded-full border border-[#C5A047] object-cover shadow-md"
                    onError={(e) => {
                      e.currentTarget.src = '/Logo-White-1.png';
                    }}
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {article.authorDetails.name}
                    </p>
                    <p className="text-xs text-white/60">{article.authorDetails.role}</p>
                  </div>
                </div>

                {/* Article Interaction Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLike}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider backdrop-blur-md transition ${
                      liked
                        ? 'border-red-500 bg-red-500/20 text-red-400'
                        : 'border-white/20 bg-black/40 text-white/80 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-red-500 text-red-500' : ''}`} />
                    <span>{likeCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold uppercase tracking-wider backdrop-blur-md transition ${
                      bookmarked
                        ? 'border-[#C5A047] bg-[#C5A047]/20 text-[#C5A047]'
                        : 'border-white/20 bg-black/40 text-white/80 hover:border-white/40 hover:text-white'
                    }`}
                    title={bookmarked ? 'Saved to bookmarks' : 'Save this article'}
                    aria-label="Save article"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${bookmarked ? 'fill-[#C5A047]' : ''}`}
                    />
                    <span>{saveCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A047] bg-[#C5A047] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" /> Share
                      </>
                    )}
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── ARTICLE BODY ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-3xl overflow-x-hidden px-6 py-16 md:py-24">
          <div className="min-w-0">
            {/* Lead Paragraph */}
            {article.excerpt && (
              <Reveal delay={0.05}>
                <p className="break-words [overflow-wrap:anywhere] text-lg font-medium leading-relaxed text-ink/90 dark:text-white/90 sm:text-xl sm:leading-8">
                  {renderInlineFormatting(article.excerpt)}
                </p>
              </Reveal>
            )}

            {/* Simple Article Body (Topics, Paragraphs, Bold/Italic/Underline, Lists) */}
            <div className="mt-8">
              {article.body ? (
                <SimpleArticleBody content={article.body} />
              ) : article.sections && article.sections.length > 0 ? (
                <div className="space-y-8">
                  {article.sections.map((section, idx) => (
                    <section key={idx} id={`section-${idx}`} className="space-y-4">
                      {section.heading && (
                        <h2 className="pt-4 font-cormorant text-2xl font-light uppercase tracking-[0.04em] text-ink dark:text-white sm:text-3xl">
                          {section.heading}
                        </h2>
                      )}

                      <div className="space-y-5 text-base leading-relaxed text-ink/80 dark:text-white/80 sm:text-lg sm:leading-8">
                        {section.paragraphs.map((p, pIdx) => (
                          <p key={pIdx}>{renderInlineFormatting(p)}</p>
                        ))}
                      </div>

                      {section.bulletPoints && section.bulletPoints.length > 0 && (
                        <ul className="space-y-2.5 pl-5 list-disc text-base leading-relaxed text-ink/80 marker:text-[#C5A047] dark:text-white/80 sm:text-lg">
                          {section.bulletPoints.map((item, bIdx) => (
                            <li key={bIdx}>{renderInlineFormatting(item)}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              ) : (
                <div className="space-y-5 text-base leading-relaxed text-ink/80 dark:text-white/80 sm:text-lg sm:leading-8">
                  {article.content.map((paragraph, index) => (
                    <p key={index}>{renderInlineFormatting(paragraph)}</p>
                  ))}
                </div>
              )}
            </div>

            {/* Story Tags */}
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-6 dark:border-white/10">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink/50 dark:text-white/50">
                <Tag className="h-3.5 w-3.5 text-[#C5A047]" /> Tags:
              </span>
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  to="/blog"
                  className="rounded-full bg-black/5 px-3 py-1 text-xs font-semibold text-ink/75 transition hover:bg-[#0A2472] hover:text-white dark:bg-white/5 dark:text-white/75 dark:hover:bg-[#C5A047] dark:hover:text-black"
                >
                  #{tag}
                </Link>
              ))}
            </div>

            {/* Social Feedback Bar */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLike}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                    liked
                      ? 'bg-red-500 text-white'
                      : 'bg-black/5 text-ink hover:bg-red-500/10 hover:text-red-500 dark:bg-white/10 dark:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-white' : ''}`} />
                  <span>{liked ? 'Liked' : 'Like'} ({likeCount})</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                    bookmarked
                      ? 'bg-[#C5A047] text-black'
                      : 'bg-black/5 text-ink hover:bg-[#C5A047]/20 hover:text-[#0A2472] dark:bg-white/10 dark:text-white dark:hover:text-[#C5A047]'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-black' : ''}`} />
                  <span>{bookmarked ? 'Saved' : 'Save'} ({saveCount})</span>
                </button>
              </div>

              {/* Share icons */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink/50 dark:text-white/50">
                  Share:
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy link"
                  className="rounded-full bg-black/5 p-2 text-ink/70 transition hover:bg-[#C5A047] hover:text-black dark:bg-white/10 dark:text-white"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    window.location.href
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on LinkedIn"
                  className="rounded-full bg-black/5 p-2 text-ink/70 transition hover:bg-[#C5A047] hover:text-black dark:bg-white/10 dark:text-white"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    window.location.href
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on Facebook"
                  className="rounded-full bg-black/5 p-2 text-ink/70 transition hover:bg-[#C5A047] hover:text-black dark:bg-white/10 dark:text-white"
                >
                  <Facebook className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Next / Previous Story Switcher */}
            <div className="mt-12 grid gap-4 border-t border-ink/10 pt-8 dark:border-white/10 sm:grid-cols-2">
              <Link
                to={`/blog/${prevArticle.id}`}
                className="group rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-[#C5A047] dark:border-white/10 dark:bg-white/5"
              >
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/40 dark:text-white/40">
                  <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" /> Previous Story
                </span>
                <p className="mt-2 font-cormorant text-lg font-light uppercase text-ink line-clamp-1 group-hover:text-[#0A2472] dark:text-white dark:group-hover:text-[#C5A047]">
                  {prevArticle.title}
                </p>
              </Link>

              <Link
                to={`/blog/${nextArticle.id}`}
                className="group rounded-2xl border border-ink/10 bg-white p-5 text-right transition hover:border-[#C5A047] dark:border-white/10 dark:bg-white/5"
              >
                <span className="flex items-center justify-end gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/40 dark:text-white/40">
                  Next Story <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </span>
                <p className="mt-2 font-cormorant text-lg font-light uppercase text-ink line-clamp-1 group-hover:text-[#0A2472] dark:text-white dark:group-hover:text-[#C5A047]">
                  {nextArticle.title}
                </p>
              </Link>
            </div>
          </div>
        </section>

        {/* ── RELATED STORIES SECTION ─────────────────────────────────── */}
        <section className="border-t border-ink/10 bg-[#ebe5d8] px-6 py-20 text-ink dark:border-white/10 dark:bg-[#0A0606] dark:text-white">
          <div className="mx-auto max-w-5xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#0A2472] dark:text-[#C5A047]">
                  Related Dispatches
                </p>
                <h2 className="mt-2 font-cormorant text-3xl font-light uppercase tracking-[0.04em] text-ink dark:text-white sm:text-4xl">
                  More from the Gazette
                </h2>
              </div>
              <Link
                to="/blog"
                className="hidden items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A2472] transition hover:text-[#C5A047] dark:text-[#C5A047] dark:hover:text-white sm:flex"
              >
                View All Stories <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {relatedArticles.map((item) => (
                <Link
                  key={item.id}
                  to={`/blog/${item.id}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-black/5 bg-white p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-[#120E15]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#0A2472] dark:text-[#C5A047]">
                      <span>{item.category}</span>
                      <span className="text-ink/40 dark:text-white/40">{item.readingTime}</span>
                    </div>
                    <h3 className="mt-3 font-cormorant text-2xl font-light uppercase leading-snug tracking-[0.03em] text-ink transition group-hover:text-[#0A2472] dark:text-white dark:group-hover:text-[#C5A047]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-ink/65 line-clamp-2 dark:text-white/65">
                      {item.excerpt}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-ink/5 pt-4 dark:border-white/10">
                    <span className="text-xs font-semibold text-ink/70 dark:text-white/50">{item.author}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#0A2472] transition-transform group-hover:translate-x-1 dark:text-[#C5A047]">
                      Read Story <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </article>
    </main>
  );
}
