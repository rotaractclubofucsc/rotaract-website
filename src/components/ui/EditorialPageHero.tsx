import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { normalizeOptimizedAssetPath } from '../../lib/optimizeImagePath';

export interface HeroMetric {
  value: string;
  label: string;
  accent?: 'gold' | 'white';
}

export interface HeroAction {
  label: string;
  href?: string;
  to?: string;
  variant?: 'primary' | 'secondary';
}

export interface EditorialPageHeroProps {
  backgroundImage: string;
  backgroundAlt: string;
  fallbackImage?: string;
  heroTitlePrimary: string;
  heroTitleAccent?: string;
  overviewTitlePrimary: string;
  overviewTitleAccent?: string;
  overviewSubtitle: string;
  tagline: string;
  subTagline?: string;
  metrics?: HeroMetric[];
  eyebrow: string;
  leadParagraph: string;
  secondaryParagraph?: string;
  actions?: HeroAction[];
  rightExtra?: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
}

export function EditorialPageHero({
  backgroundImage,
  backgroundAlt,
  fallbackImage,
  heroTitlePrimary,
  heroTitleAccent,
  overviewTitlePrimary,
  overviewTitleAccent,
  overviewSubtitle,
  tagline,
  subTagline,
  metrics,
  eyebrow,
  leadParagraph,
  secondaryParagraph,
  actions,
  rightExtra,
  children,
  contentClassName
}: EditorialPageHeroProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const { scrollY } = useScroll();
  const blurAmount = useTransform(scrollY, [0, 550], [0, 10]);
  const brightnessAmount = useTransform(scrollY, [0, 550], [92, 42]);
  const imageFilter = useTransform(
    [blurAmount, brightnessAmount],
    (values: (string | number)[]) =>
      `blur(${values[0]}px) brightness(${values[1]}%) contrast(105%)`
  );
  const overlayOpacity = useTransform(scrollY, [0, 550], [0.2, 0.82]);

  useEffect(() => {
    const el = backdropRef.current;
    if (!el) return;
    let hidden = false;
    const sync = () => {
      const shouldHide = window.scrollY > window.innerHeight * 2.15;
      if (shouldHide !== hidden) {
        hidden = shouldHide;
        el.style.visibility = shouldHide ? 'hidden' : 'visible';
      }
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  const resolvedBg = normalizeOptimizedAssetPath(backgroundImage);
  const resolvedFallback = fallbackImage ? normalizeOptimizedAssetPath(fallbackImage) : undefined;

  return (
    <main className="relative w-full bg-black text-white selection:bg-[#C5A047] selection:text-black">
      {/* ── FIXED FULL-SCREEN HERO BACKGROUND WITH BLUR & DARKEN ON SCROLL ── */}
      <div ref={backdropRef} className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div className="h-full w-full" style={{ filter: imageFilter }}>
          <img
            src={resolvedBg}
            alt={backgroundAlt}
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover"
            onError={
              resolvedFallback
                ? (e) => {
                    e.currentTarget.src = resolvedFallback;
                  }
                : undefined
            }
          />
        </motion.div>

        {/* Dynamic Dark Overlay (darkens as you scroll) */}
        <motion.div
          className="absolute inset-0 bg-black pointer-events-none"
          style={{ opacity: overlayOpacity }}
        />

        {/* Persistent top gradient for navbar legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
        />

        {/* Persistent bottom gradient for title legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-80 sm:h-[420px] bg-gradient-to-t from-black/95 via-black/60 to-transparent"
        />
      </div>

      {/* ── SECTION 1: FULLSCREEN HERO VIEWPORT (Title on Bottom-Left) ── */}
      <section className="relative z-20 flex min-h-screen w-full flex-col justify-end px-6 pb-8 sm:px-12 sm:pb-12 md:pb-16">
        <div className="max-w-4xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            <h1 className="font-cormorant text-4xl font-light tracking-[0.09em] text-white sm:text-5xl md:text-6xl lg:text-[4.75rem] leading-[1.08] uppercase select-none">
              {heroTitlePrimary}
              {heroTitleAccent && (
                <>
                  <br />
                  <span style={{ color: 'rgb(197, 160, 71)' }} className="font-normal">
                    {heroTitleAccent}
                  </span>
                </>
              )}
            </h1>
          </motion.div>
        </div>
      </section>

      {/* ── SECTION 2: EDITORIAL OVERVIEW ON SCROLL ── */}
      <section className="relative z-20 flex min-h-screen w-full items-center px-6 py-28 sm:px-12 lg:py-36">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left Column: Heading, Tagline & Metrics */}
            <div className="relative lg:col-span-7">
              <h2 className="relative z-10 font-cormorant text-3xl font-light uppercase leading-[1.1] tracking-[0.09em] text-white sm:text-4xl md:text-5xl lg:text-[4.25rem]">
                {overviewTitlePrimary}
                {overviewTitleAccent && (
                  <>
                    {' '}
                    <span style={{ color: 'rgb(197, 160, 71)' }} className="font-normal">
                      {overviewTitleAccent}
                    </span>
                  </>
                )}
              </h2>

              <p className="relative z-10 mt-3 font-cormorant text-sm uppercase tracking-[0.24em] text-white/60 sm:text-base">
                {overviewSubtitle}
              </p>

              <div className="relative z-10 mt-10 space-y-2 font-cormorant text-2xl font-light tracking-wide text-white/90 sm:text-3xl">
                <p>{tagline}</p>
                {subTagline && (
                  <p className="text-sm font-body font-light text-white/60 normal-case tracking-normal">
                    {subTagline}
                  </p>
                )}
              </div>

              {metrics && metrics.length > 0 && (
                <div className="relative z-10 mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
                  {metrics.map((metric, index) => {
                    const isGold =
                      metric.accent !== undefined
                        ? metric.accent === 'gold'
                        : index % 2 === 0;
                    return (
                      <div key={metric.label}>
                        <p
                          className={`font-cormorant text-3xl font-light sm:text-4xl ${
                            isGold ? 'text-[#C5A047]' : 'text-white'
                          }`}
                        >
                          {metric.value}
                        </p>
                        <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-white/60">
                          {metric.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Eyebrow, Paragraphs, Optional Extra & Actions */}
            <div className="flex flex-col items-start space-y-6 lg:col-span-5 lg:pt-16">
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#C5A047]">
                {eyebrow}
              </span>

              <p className="font-body text-base font-light leading-relaxed text-white/85 sm:text-lg">
                {leadParagraph}
              </p>

              {secondaryParagraph && (
                <p className="font-body text-sm font-light leading-relaxed text-white/65">
                  {secondaryParagraph}
                </p>
              )}

              {rightExtra && <div className="w-full pt-2">{rightExtra}</div>}

              {actions && actions.length > 0 && (
                <div className="pt-4 flex flex-wrap gap-4">
                  {actions.map((action) => {
                    const isPrimary = (action.variant || 'primary') === 'primary';
                    const className = isPrimary
                      ? 'group inline-flex items-center gap-3 border border-white bg-white px-7 py-3.5 font-cormorant text-sm uppercase tracking-[0.22em] text-black transition-all duration-300 hover:bg-transparent hover:text-white'
                      : 'inline-flex items-center gap-3 border border-white/30 bg-transparent px-6 py-3.5 font-cormorant text-sm uppercase tracking-[0.22em] text-white transition-all duration-300 hover:border-[#C5A047] hover:text-[#C5A047]';
                    const content = (
                      <>
                        <span>{action.label}</span>
                        {isPrimary && (
                          <span className="text-red-600 transition-transform duration-300 group-hover:translate-x-1">
                            ♦
                          </span>
                        )}
                      </>
                    );

                    if (action.to) {
                      return (
                        <Link key={action.label} to={action.to} className={className}>
                          {content}
                        </Link>
                      );
                    }

                    return (
                      <a key={action.label} href={action.href} className={className}>
                        {content}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 3+: OPAQUE CONTENT WRAPPER ── */}
      <div
        className={`relative z-20 w-full ${
          contentClassName || 'bg-cream text-ink dark:bg-ink dark:text-white'
        }`}
      >
        {children}
      </div>
    </main>
  );
}
