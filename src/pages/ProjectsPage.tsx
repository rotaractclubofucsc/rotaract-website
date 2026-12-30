import { useEffect, useMemo, useRef, useState } from 'react';
import { ProjectDiscoveryCard } from '../components/impact/ProjectDiscoveryCard';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import {
  getProjects,
  getCachedSupabaseProjects,
  fetchProjectsFromSupabase,
  type ProjectCatalogItem,
} from '../lib/impactData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchSiteSettingsFromSupabase,
  getSiteSettings,
  type ProjectsHeroMetric
} from '../lib/siteContentData';

const PROJECTS_HERO_IMAGE = '/assets/heroes/projects_hero.webp';

const STATEMENT_WORDS =
  'ROTARACTORS BRING SHARP PURPOSE AND DEEP EMPATHY TO BUILD LASTING INITIATIVES THAT UPLIFT EVERY COMMUNITY.'.split(
    ' '
  );

const smoothRange = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function ProjectStatementSection() {
  const textRef = useRef<HTMLParagraphElement>(null);
  const emblemRef = useRef<HTMLSpanElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const totalChars = useMemo(
    () => STATEMENT_WORDS.reduce((sum, word) => sum + word.length, 0),
    []
  );

  useEffect(() => {
    const textEl = textRef.current;
    if (!textEl) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let textHeight = textEl.offsetHeight || 1;
    const lastCharOpacity = new Float32Array(totalChars).fill(-1);
    let lastEmblemOpacity = -1;

    const applyProgress = (p: number) => {
      const clamped = p < 0 ? 0 : p > 1 ? 1 : p;

      // Inline gold Rotaract mark smoothly illuminates first
      const emblemT = smoothRange(0, 0.14, clamped);
      if (emblemRef.current && Math.abs(emblemT - lastEmblemOpacity) > 0.005) {
        lastEmblemOpacity = emblemT;
        emblemRef.current.style.opacity = (0.3 + emblemT * 0.7).toFixed(3);
        const s = reducedMotion ? 1 : 0.9 + emblemT * 0.1;
        emblemRef.current.style.transform = `translateY(0.06em) scale(${s.toFixed(3)})`;
      }

      // Strictly start bolding from letter #1 ('R') -> final '.' with zero layout reflow
      const wave = 5;
      const denom = Math.max(1, totalChars - 1);
      const band = wave / Math.max(1, totalChars);
      const head = clamped * (1 + band);

      for (let i = 0; i < totalChars; i++) {
        const charEl = charRefs.current[i];
        if (!charEl) continue;

        const charPos = i / denom;
        const c = smoothRange(charPos, charPos + band, head);
        const val = 0.16 + c * 0.84;

        if (Math.abs(val - lastCharOpacity[i]) > 0.005) {
          lastCharOpacity[i] = val;
          charEl.style.opacity = val.toFixed(3);
        }
      }
    };

    let currentP = 0;
    let lastAppliedP = -1;
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Single DOM read per frame measuring the actual statement text element
      const rectTop = textEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      let rawP = Math.max(
        0,
        Math.min(1, (vh * 0.85 - rectTop) / Math.max(1, vh * 0.55 + textHeight * 0.2))
      );

      // Ensure full bold reveal before reaching the bottom of the page
      if (
        window.scrollY + vh >= document.documentElement.scrollHeight - 8 &&
        rectTop < vh * 0.72
      ) {
        rawP = 1;
      }

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-14 * dt);
      let nextP = currentP + (rawP - currentP) * dtLerp;
      let needsMoreFrames = false;

      if (Math.abs(rawP - nextP) <= 0.0005) {
        nextP = rawP;
      } else {
        needsMoreFrames = true;
      }

      currentP = nextP;

      if (Math.abs(nextP - lastAppliedP) > 0.0003) {
        lastAppliedP = nextP;
        applyProgress(nextP);
      }

      if (needsMoreFrames) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTime = 0;
      }
    };

    const startLoop = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => startLoop();
    const handleResize = () => {
      textHeight = textEl.offsetHeight || 1;
      lastAppliedP = -1;
      startLoop();
    };
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      lastAppliedP = -1;
      startLoop();
    };

    tick(performance.now());

    const resizeObserver = new ResizeObserver(() => {
      textHeight = textEl.offsetHeight || 1;
      lastAppliedP = -1;
      startLoop();
    });
    resizeObserver.observe(textEl);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery.addEventListener?.('change', handleMotionChange);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener?.('change', handleMotionChange);
    };
  }, [totalChars]);

  let globalCharIdx = 0;

  return (
    <section
      aria-label="Our Purpose Statement"
      className="mx-auto max-w-6xl px-6 pt-28 pb-16 sm:pt-36 sm:pb-24 lg:pt-44 lg:pb-28"
    >
      <p className="mb-10 text-center font-mono text-[11px] uppercase tracking-[0.28em] text-gold-dark dark:text-gold sm:mb-14 sm:text-xs">
        ◆ &nbsp;Rotaract UCSC · Create Lasting Impact
      </p>

      <p
        ref={textRef}
        className="font-cormorant text-3xl font-semibold uppercase leading-[1.12] tracking-[0.04em] text-ink dark:text-[#ECECE8] sm:text-5xl md:text-6xl lg:text-[4.25rem]"
      >
        {/* First-line indent matching editorial statement silhouette */}
        <span aria-hidden="true" className="inline-block w-0 sm:w-[14%] md:w-[22%]" />
        {/* Inline gold dual-arc emblem */}
        <span
          ref={emblemRef}
          aria-hidden="true"
          style={{ opacity: 0.3, transform: 'translateY(0.06em) scale(0.9)' }}
          className="mr-3 inline-flex h-[0.72em] w-[0.82em] items-center justify-center align-baseline text-gold will-change-[transform,opacity]"
        >
          <svg viewBox="0 0 40 32" fill="currentColor" className="h-full w-full">
            <path d="M2 2C11.5 2 18.5 8.5 18.5 16C18.5 23.5 11.5 30 2 30V2Z" />
            <path d="M38 2C28.5 2 21.5 8.5 21.5 16C21.5 23.5 28.5 30 38 30V2Z" />
          </svg>
        </span>
        {STATEMENT_WORDS.map((word, wordIdx) => (
          <span key={wordIdx}>
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((char, charInWordIdx) => {
                const refIdx = globalCharIdx++;
                return (
                  <span
                    key={charInWordIdx}
                    ref={(el) => {
                      charRefs.current[refIdx] = el;
                    }}
                    style={{ opacity: 0.16 }}
                    className="inline-block will-change-[opacity]"
                  >
                    {char}
                  </span>
                );
              })}
            </span>
            {wordIdx < STATEMENT_WORDS.length - 1 ? ' ' : ''}
          </span>
        ))}
      </p>
    </section>
  );
}

export function ProjectsPage() {
  const [heroMetrics, setHeroMetrics] = useState<ProjectsHeroMetric[]>(
    () => getSiteSettings().projectsHeroMetrics
  );
  const initialCached = isSupabaseConfigured ? getCachedSupabaseProjects() : getProjects();
  const [catalog, setCatalog] = useState<ProjectCatalogItem[]>(() => initialCached ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isSupabaseConfigured && initialCached === null
  );

  useEffect(() => {
    let active = true;
    const syncMetrics = () => setHeroMetrics(getSiteSettings().projectsHeroMetrics);
    syncMetrics();
    void fetchSiteSettingsFromSupabase().then((s) => {
      if (active && s) setHeroMetrics(s.projectsHeroMetrics);
    });
    window.addEventListener('storage', syncMetrics);
    window.addEventListener('rotaract_site_settings_updated', syncMetrics);
    return () => {
      active = false;
      window.removeEventListener('storage', syncMetrics);
      window.removeEventListener('rotaract_site_settings_updated', syncMetrics);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!isSupabaseConfigured) {
        setCatalog(getProjects());
        setIsLoading(false);
        return;
      }

      const cached = getCachedSupabaseProjects();
      if (cached !== null) {
        setCatalog(cached);
        setIsLoading(false);
      }

      void fetchProjectsFromSupabase().then((rows) => {
        if (!active) return;
        if (rows !== null) {
          setCatalog(rows.filter((item) => item.visibility !== 'private'));
        } else {
          setCatalog(getProjects());
        }
        setIsLoading(false);
      });
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_projects_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_projects_updated', sync);
    };
  }, []);

  const projects = useMemo(
    () => [...catalog].sort((a, b) => b.year.localeCompare(a.year)),
    [catalog]
  );

  return (
    <EditorialPageHero
      backgroundImage={PROJECTS_HERO_IMAGE}
      backgroundAlt="Rotaract Club of UCSC projects and impact initiatives"
      heroTitlePrimary="Our"
      heroTitleAccent="Projects"
      overviewTitlePrimary="Impact"
      overviewTitleAccent="Archive"
      overviewSubtitle="Rotaract Club of UCSC · Projects Catalog"
      tagline="“Every project is a shared signature.”"
      subTagline="Discover the initiatives, people, and moments turning intention into visible change."
      metrics={heroMetrics.map((m) => ({
        value: `${m.target}${m.suffix}`,
        label: m.label,
        accent: m.gold ? 'gold' : 'white'
      }))}
      eyebrow="Mandate & Impact"
      leadParagraph="Across every avenue of service, our members design and deliver initiatives that create tangible, lasting value for undergraduates, local communities, and international partners."
      secondaryParagraph="Explore our complete archive to see the stories, milestones, and teams behind each initiative."
      actions={[
        { label: 'Explore Projects', href: '#projects-catalog', variant: 'primary' },
        { label: 'Explore Avenues', to: '/avenues/club-service', variant: 'secondary' },
      ]}
      contentClassName="bg-cream pb-24 pt-14 text-ink dark:bg-ink dark:text-white"
    >
      <section id="projects-catalog" className="mx-auto max-w-6xl scroll-mt-24 px-6 pt-6">
        <Reveal className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-grotesk text-sm font-bold uppercase tracking-[0.18em] text-navy-500 dark:text-gold">
              Selected stories
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">
              Explore the work.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-ink/55 dark:text-white/55">
            Open a project to see the people, milestones and details behind the impact.
          </p>
        </Reveal>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="animate-pulse overflow-hidden rounded-4xl border border-black/5 bg-white shadow-soft dark:border-white/10 dark:bg-white/5"
              >
                <div className="aspect-[16/10] bg-black/10 dark:bg-white/10" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-1/3 rounded bg-black/10 dark:bg-white/10" />
                  <div className="h-6 w-4/5 rounded bg-black/10 dark:bg-white/10" />
                  <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectDiscoveryCard key={project.id} project={project} index={index} />
            ))}
          </div>
        ) : (
          <div className="rounded-5xl border border-dashed border-navy-500/25 bg-white/60 px-8 py-20 text-center dark:bg-white/5">
            <p className="font-display text-2xl font-bold">No project stories available yet.</p>
          </div>
        )}
      </section>

      <ProjectStatementSection />
    </EditorialPageHero>
  );
}
