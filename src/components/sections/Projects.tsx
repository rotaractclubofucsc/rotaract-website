import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  fetchProjectsFromSupabase,
  getProjects,
  type ProjectCatalogItem
} from '../../lib/impactData';

const smoothRange = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function selectFeaturedProjects(all: ProjectCatalogItem[]) {
  const pub = all.filter((p) => p.visibility !== 'private');
  const sorted = [...pub].sort((a, b) => {
    const fDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (fDiff !== 0) return fDiff;
    return (a.orderIndex ?? 999) - (b.orderIndex ?? 999);
  });
  return sorted.slice(0, 3);
}

export function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState(() => selectFeaturedProjects(getProjects()));
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    let active = true;
    const sync = () => setProjects(selectFeaturedProjects(getProjects()));
    sync();
    void fetchProjectsFromSupabase().then((rows) => {
      if (active && rows) setProjects(selectFeaturedProjects(rows));
    });
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_projects_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_projects_updated', sync);
    };
  }, []);

  const chaptersRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const chapterInnerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const veilRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const ringRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const scrollToChapter = useCallback((index: number) => {
    const chaptersEl = chaptersRef.current;
    const chapterEl = chapterRefs.current[index];
    if (!chaptersEl || !chapterEl) return;

    const vh = window.innerHeight || 1;
    const focusY = window.innerWidth >= 1024 ? vh * 0.5 : vh * 0.7;
    const chaptersTop = chaptersEl.getBoundingClientRect().top;
    const chapterCenter = chaptersTop + chapterEl.offsetTop + chapterEl.offsetHeight * 0.5;
    const targetY = window.scrollY + chapterCenter - focusY;

    window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const chaptersEl = chaptersRef.current;
    if (!chaptersEl) return;

    const count = projects.length;
    if (!count) return;
    const chapterGeometry: Array<{ top: number; height: number }> = Array.from(
      { length: count },
      () => ({ top: 0, height: 420 })
    );

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let spreadScale = 1;
    let isDesktop = true;

    const measure = () => {
      const vw = window.innerWidth || 1280;
      isDesktop = vw >= 1024;
      spreadScale = vw < 640 ? 0.42 : vw < 1024 ? 0.68 : 1;

      for (let i = 0; i < count; i++) {
        const el = chapterRefs.current[i];
        if (!el) continue;
        chapterGeometry[i].top = el.offsetTop;
        chapterGeometry[i].height = el.offsetHeight || 420;
      }
    };

    const applyState = (p: number) => {
      // 1. Update fanned 3-card deck shuffle
      for (let i = 0; i < count; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        let d = (((i - p) % count) + count) % count;
        if (d > count / 2) d -= count;

        const theta = (d / count) * Math.PI * 2;
        const depth = Math.cos(theta); // +1 front, -0.5 fanned back, -1 behind
        const side = Math.sin(theta);
        const absD = Math.abs(d);
        const signD = d === 0 ? 0 : d > 0 ? 1 : -1;

        // Physically smooth arc peel as a card swaps between front and back
        const peelBoost = reducedMotion ? 0 : Math.sin(Math.min(1, absD) * Math.PI);

        const x = (side * 76 + signD * peelBoost * 68) * spreadScale;
        const y = (1 - depth) * 8 - peelBoost * 15;
        const rot = (side * 3.8 + signD * peelBoost * 4.5) * (spreadScale < 0.6 ? 0.75 : 1);
        const scale = 0.84 + (depth + 1) * 0.5 * 0.16 + peelBoost * 0.02;
        const opacity = 0.44 + (depth + 1) * 0.5 * 0.56;
        const zIndex = Math.round((depth + 1) * 100 - d * 2);

        cardEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        cardEl.style.opacity = opacity.toFixed(4);
        cardEl.style.zIndex = String(zIndex);

        const veilEl = veilRefs.current[i];
        if (veilEl) {
          veilEl.style.opacity = ((1 - Math.max(0, depth)) * 0.55).toFixed(4);
        }

        const ringEl = ringRefs.current[i];
        if (ringEl) {
          ringEl.style.opacity = Math.max(0, depth * 2 - 1).toFixed(4);
        }
      }

      // 2. Dim & gently settle neighboring story chapters
      for (let i = 0; i < count; i++) {
        const innerEl = chapterInnerRefs.current[i];
        if (!innerEl) continue;

        const dist = Math.abs(i - p);
        const focus = 1 - smoothRange(0.12, 0.85, dist);
        const liftY = reducedMotion ? 0 : (1 - focus) * 14;

        innerEl.style.opacity = (0.24 + focus * 0.76).toFixed(4);
        innerEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0)`;
      }

      // 3. Only update React state when crossing a chapter boundary
      const rounded = Math.max(0, Math.min(count - 1, Math.round(p)));
      if (rounded !== activeIndexRef.current) {
        activeIndexRef.current = rounded;
        setActiveIndex(rounded);
      }
    };

    let currentP = 0;
    let lastAppliedP = -1;
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Single DOM geometry read per frame
      const chaptersTop = chaptersEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const focusY = isDesktop ? vh * 0.5 : vh * 0.7;

      const c0 = chaptersTop + chapterGeometry[0].top + chapterGeometry[0].height * 0.5;
      const cLast =
        chaptersTop +
        chapterGeometry[count - 1].top +
        chapterGeometry[count - 1].height * 0.5;

      let rawP = 0;
      if (focusY <= c0) {
        rawP = 0;
      } else if (focusY >= cLast) {
        rawP = count - 1;
      } else {
        for (let k = 0; k < count - 1; k++) {
          const ck = chaptersTop + chapterGeometry[k].top + chapterGeometry[k].height * 0.5;
          const ckNext =
            chaptersTop + chapterGeometry[k + 1].top + chapterGeometry[k + 1].height * 0.5;
          if (focusY >= ck && focusY <= ckNext) {
            rawP = k + (focusY - ck) / Math.max(1, ckNext - ck);
            break;
          }
        }
      }

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
      let nextP = currentP + (rawP - currentP) * dtLerp;
      let needsMoreFrames = false;

      if (Math.abs(rawP - nextP) <= 0.0005) {
        nextP = rawP;
      } else {
        needsMoreFrames = true;
      }

      currentP = nextP;

      if (Math.abs(nextP - lastAppliedP) > 0.0002) {
        lastAppliedP = nextP;
        applyState(nextP);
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
      measure();
      lastAppliedP = -1;
      startLoop();
    };
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      lastAppliedP = -1;
      startLoop();
    };

    measure();
    tick(performance.now());

    const resizeObserver = new ResizeObserver(() => {
      measure();
      lastAppliedP = -1;
      startLoop();
    });
    resizeObserver.observe(chaptersEl);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery.addEventListener?.('change', handleMotionChange);

    let disposed = false;
    document.fonts?.ready.then(() => {
      if (disposed) return;
      measure();
      lastAppliedP = -1;
      startLoop();
    });

    return () => {
      disposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener?.('change', handleMotionChange);
    };
  }, [projects.length]);

  return (
    <section
      id="projects"
      aria-label="Latest Projects"
      className="relative z-20 w-full overflow-x-clip bg-black text-[#ECECE8]"
    >
      {/* Subtle ambient gold glow behind the deck */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/2 h-[38rem] w-[38rem] -translate-y-1/2 translate-x-1/4 rounded-full bg-gold/[0.06] blur-3xl"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 lg:grid-cols-[0.86fr_1.14fr] lg:items-start">
        {/* ── Sticky Fanned 3-Card Deck (shared on mobile & desktop) ──────── */}
        <div className="sticky top-0 z-20 order-1 flex flex-col items-center justify-center bg-gradient-to-b from-black via-black/95 to-transparent px-6 pt-20 pb-5 lg:order-2 lg:h-[100dvh] lg:bg-none lg:px-10 lg:py-0 xl:px-14">
          <div className="mb-4 flex items-center gap-3 lg:mb-7">
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-gold/85 sm:text-[11px]">
              0{activeIndex + 1} / 0{projects.length}
            </span>
            <span className="h-px w-6 bg-gold/40" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40 sm:text-[11px]">
              Scroll to explore
            </span>
          </div>

          <div className="relative h-[30vh] min-h-[205px] max-h-[260px] w-full max-w-[330px] sm:h-[34vh] sm:max-h-[300px] sm:max-w-[400px] lg:h-[56vh] lg:min-h-[360px] lg:max-h-[560px] lg:max-w-[480px]">
            {projects.map((project, index) => (
              <button
                key={project.id}
                type="button"
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                onClick={() => {
                  if (index === activeIndexRef.current) {
                    navigate(`/projects/${project.id}`);
                  } else {
                    scrollToChapter(index);
                  }
                }}
                aria-label={
                  index === activeIndex
                    ? `Explore ${project.title}`
                    : `Jump to ${project.title}`
                }
                aria-current={index === activeIndex ? 'true' : undefined}
                className="absolute inset-0 h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-ink p-0 text-left shadow-[0_28px_70px_-15px_rgba(0,0,0,0.9)] will-change-[transform,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:rounded-none"
              >
                <img
                  src={project.image}
                  alt={project.title}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="block h-full w-full select-none object-cover"
                />
                {/* Depth gradient scrim */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                />
                {/* GPU-composited dim veil for non-active back cards */}
                <span
                  ref={(el) => {
                    veilRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{ opacity: index === 0 ? 0 : 0.45 }}
                  className="pointer-events-none absolute inset-0 bg-black will-change-[opacity]"
                />
                {/* GPU-composited gold frame highlight for front card */}
                <span
                  ref={(el) => {
                    ringRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{ opacity: index === 0 ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-gold/50 will-change-[opacity]"
                />
              </button>
            ))}
          </div>

          {/* Clickable chapter indicator dots */}
          <div className="mt-5 flex items-center gap-3 lg:mt-9">
            {projects.map((project, index) => (
              <button
                key={project.id}
                type="button"
                aria-label={`Show ${project.title}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => scrollToChapter(index)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === activeIndex ? 'w-9 bg-gold' : 'w-2 bg-white/30 hover:bg-white/65'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── Scrolling Storytelling Chapters ─────────────────────────────── */}
        <div
          ref={chaptersRef}
          className="relative z-10 order-2 px-6 pb-[16vh] sm:px-12 lg:order-1 lg:px-14 lg:py-[10vh] xl:px-16"
        >
          {projects.map((project, index) => (
            <article
              key={project.id}
              ref={(el) => {
                chapterRefs.current[index] = el;
              }}
              className="flex min-h-[46vh] flex-col justify-center py-10 lg:min-h-[80vh] lg:py-16"
            >
              <div
                ref={(el) => {
                  chapterInnerRefs.current[index] = el;
                }}
                style={{
                  opacity: index === 0 ? 1 : 0.24,
                  transform: index === 0 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
                }}
                className="max-w-xl will-change-[transform,opacity]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold sm:text-xs">
                  ◆ &nbsp;Latest Projects · 0{index + 1} / 0{projects.length}
                </span>

                <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-white/45">
                  {project.status} / {project.category}
                </p>

                <h2 className="mt-3 font-cormorant text-3xl font-light uppercase leading-[0.98] tracking-[0.04em] text-[#ECECE8] sm:mt-4 sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
                  {project.title}
                </h2>

                <p className="mt-4 max-w-md font-body text-xs font-light leading-relaxed text-white/70 sm:mt-6 sm:text-base sm:leading-7">
                  {project.description}
                </p>

                <div className="mt-6 flex items-center gap-5 sm:mt-8">
                  <Link
                    to={`/projects/${project.id}`}
                    className="group inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-gold transition-colors hover:text-white"
                  >
                    <span>Explore project</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <span className="font-mono text-xs tracking-widest text-white/35">
                    {project.date}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Projects;
