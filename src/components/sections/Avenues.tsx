import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface HomepageAvenue {
  slug: string;
  number: string;
  title: string;
  description: string;
  image: string;
  objectPosition: string;
}

const HOMEPAGE_AVENUES: HomepageAvenue[] = [
  {
    slug: 'club-service',
    number: '01',
    title: 'Club Service',
    description:
      'The heartbeat of our fellowship—bringing members together through meetings, traditions, and an inclusive culture where lifelong friendships begin.',
    image: '/assets/avenues/banners/club-service.jpg',
    objectPosition: '50% 56%',
  },
  {
    slug: 'community-service',
    number: '02',
    title: 'Community Service',
    description:
      'Turning empathy into measurable action through grassroots outreach, rural education, and sustainable relief that uplifts lives across Sri Lanka.',
    image: '/assets/avenues/banners/community-service.jpg',
    objectPosition: '50% 45%',
  },
  {
    slug: 'international-relations',
    number: '03',
    title: 'International Relations',
    description:
      'Connecting UCSC to the world through twin-club partnerships, cultural exchanges, and borderless youth collaboration built on peace.',
    image: '/assets/avenues/banners/international-relations.jpg',
    objectPosition: '50% 42%',
  },
  {
    slug: 'professional-development',
    number: '04',
    title: 'Professional Development',
    description:
      "Bridging campus ambition and industry excellence with hands-on workshops, executive mentorship, and leadership training built for tomorrow's careers.",
    image: '/assets/avenues/banners/professional-development.jpg',
    objectPosition: '50% 48%',
  },
  {
    slug: 'public-relations',
    number: '05',
    title: 'Public Relations',
    description:
      'Shaping the voice and visual identity of our club—turning every act of service into stories that inspire communities to care.',
    image: '/assets/avenues/banners/public-relations.jpg',
    objectPosition: '50% 48%',
  },
  {
    slug: 'sports-recreation',
    number: '06',
    title: 'Sports & Recreation',
    description:
      'Fueling energy, teamwork, and campus spirit through competitive tournaments, e-sports showdowns, and active fellowship beyond the lecture hall.',
    image: '/assets/avenues/banners/sports-recreation.jpg',
    objectPosition: '50% 48%',
  },
  {
    slug: 'finance',
    number: '07',
    title: 'Finance Service',
    description:
      'Powering bold club ambitions through transparent stewardship, high-impact fundraisers, and strategic sponsorships that turn ideas into reality.',
    image: '/assets/avenues/banners/finance.jpg',
    objectPosition: '50% 50%',
  },
  {
    slug: 'digital-services',
    number: '08',
    title: 'Digital Services',
    description:
      "Engineering the club's digital backbone—from modern web experiences to smart automation tools that amplify every initiative we launch.",
    image: '/assets/avenues/banners/digital-services.jpg',
    objectPosition: '50% 45%',
  },
];

export function Avenues() {
  const headerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rowElsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const bgRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shutterTopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shutterBottomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const edgeGlowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const underlineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const arrowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const metaRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl) return;

    const count = HOMEPAGE_AVENUES.length;
    const currentProgress = new Float32Array(count);
    const currentParallax = new Float32Array(count);
    const lastAppliedP = new Float32Array(count).fill(-1);
    const lastAppliedY = new Float32Array(count).fill(9999);
    const rowGeometry: Array<{ top: number; height: number }> = Array.from(
      { length: count },
      () => ({ top: 0, height: 240 })
    );

    let listHeight = 1;
    let currentHeaderOpacity = 1;
    let currentFooterOpacity = 0.34;
    let lastAppliedHeaderOpacity = -1;
    let lastAppliedFooterOpacity = -1;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const smoothRange = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    const measureRows = () => {
      listHeight = listEl.offsetHeight || 1;
      for (let i = 0; i < count; i++) {
        const el = rowElsRef.current[i];
        if (!el) continue;
        rowGeometry[i].top = el.offsetTop;
        rowGeometry[i].height = el.offsetHeight || 240;
      }
    };

    const applyRowStyles = (i: number, p: number, y: number) => {
      const clampedP = p < 0.001 ? 0 : p > 0.999 ? 1 : p;

      // Staggered GPU-only choreography: eye-open shutter -> text focus -> underline -> arrow
      const pOpen = smoothRange(0.0, 0.88, clampedP);
      const pText = smoothRange(0.04, 0.9, clampedP);
      const pLine = smoothRange(0.16, 0.96, clampedP);
      const pArrow = smoothRange(0.24, 1.0, clampedP);

      const bgEl = bgRefs.current[i];
      if (bgEl) {
        bgEl.style.visibility = pOpen > 0.002 ? 'visible' : 'hidden';
        bgEl.style.opacity = pOpen.toFixed(4);
      }

      // Eye-open / eye-close horizontal shutters parting from center midline
      const openPct = pOpen * 102;
      const shutterTopEl = shutterTopRefs.current[i];
      if (shutterTopEl) {
        shutterTopEl.style.transform = `translate3d(0, ${(-openPct).toFixed(2)}%, 0)`;
      }
      const shutterBottomEl = shutterBottomRefs.current[i];
      if (shutterBottomEl) {
        shutterBottomEl.style.transform = `translate3d(0, ${openPct.toFixed(2)}%, 0)`;
      }

      const edgeGlowEl = edgeGlowRefs.current[i];
      if (edgeGlowEl) {
        edgeGlowEl.style.opacity = pLine.toFixed(4);
      }

      const imgEl = imgRefs.current[i];
      if (imgEl) {
        const scale = 1.09 - pOpen * 0.09;
        imgEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }

      const underlineEl = underlineRefs.current[i];
      if (underlineEl) {
        underlineEl.style.transform = `scaleX(${pLine.toFixed(4)})`;
        underlineEl.style.opacity = pLine > 0.01 ? '1' : '0';
      }

      const arrowEl = arrowRefs.current[i];
      if (arrowEl) {
        const shiftX = (1 - pArrow) * -36;
        arrowEl.style.opacity = pArrow.toFixed(4);
        arrowEl.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
      }

      const metaEl = metaRefs.current[i];
      if (metaEl) {
        metaEl.style.opacity = (0.24 + pText * 0.76).toFixed(4);
      }

      const titleEl = titleRefs.current[i];
      if (titleEl) {
        titleEl.style.opacity = (0.28 + pText * 0.72).toFixed(4);
        const liftY = reducedMotion ? 0 : (1 - pText) * 6;
        const titleScale = reducedMotion ? 1 : 0.965 + pText * 0.035;
        titleEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${titleScale.toFixed(4)})`;
      }
    };

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-11 * dt);
      const parallaxAmp = reducedMotion ? 0 : 30;

      // Single DOM geometry read per frame
      const listTop = listEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const focusY = vh * 0.5;

      let needsMoreFrames = false;

      for (let i = 0; i < count; i++) {
        const geom = rowGeometry[i];
        const rowCenter = listTop + geom.top + geom.height * 0.5;

        const dist = Math.abs(rowCenter - focusY);
        const fullZone = geom.height * 0.18;
        const fadeEnd = geom.height * 0.82;
        const targetAct = 1 - smoothRange(fullZone, fadeEnd, dist);

        const normOffset = Math.max(-1, Math.min(1, (rowCenter - focusY) / (vh * 0.65)));
        const targetParallax = normOffset * parallaxAmp;

        let nextP = currentProgress[i] + (targetAct - currentProgress[i]) * dtLerp;
        let nextY = currentParallax[i] + (targetParallax - currentParallax[i]) * dtLerp;

        if (Math.abs(targetAct - nextP) <= 0.001) {
          nextP = targetAct;
        } else {
          needsMoreFrames = true;
        }

        if (Math.abs(targetParallax - nextY) <= 0.05) {
          nextY = targetParallax;
        } else {
          needsMoreFrames = true;
        }

        currentProgress[i] = nextP;
        currentParallax[i] = nextY;

        if (
          Math.abs(nextP - lastAppliedP[i]) > 0.0005 ||
          Math.abs(nextY - lastAppliedY[i]) > 0.02
        ) {
          lastAppliedP[i] = nextP;
          lastAppliedY[i] = nextY;
          applyRowStyles(i, nextP, nextY);
        }
      }

      // Softly dim top header once Row 1 approaches/passes center
      const firstGeom = rowGeometry[0];
      const firstRowCenter = listTop + firstGeom.top + firstGeom.height * 0.5;
      const headerFade = smoothRange(0, firstGeom.height * 0.9, firstRowCenter - focusY);
      const targetHeaderOpacity = 0.32 + headerFade * 0.68;

      let nextHeaderOpacity =
        currentHeaderOpacity + (targetHeaderOpacity - currentHeaderOpacity) * dtLerp;
      if (Math.abs(targetHeaderOpacity - nextHeaderOpacity) <= 0.001) {
        nextHeaderOpacity = targetHeaderOpacity;
      } else {
        needsMoreFrames = true;
      }
      currentHeaderOpacity = nextHeaderOpacity;

      if (Math.abs(nextHeaderOpacity - lastAppliedHeaderOpacity) > 0.0005) {
        lastAppliedHeaderOpacity = nextHeaderOpacity;
        if (headerRef.current) {
          headerRef.current.style.opacity = nextHeaderOpacity.toFixed(4);
        }
      }

      // Softly dim bottom footer while Row 8 is at/below center; brighten once scrolling past Row 8
      const lastGeom = rowGeometry[count - 1];
      const lastRowCenter = listTop + Math.min(listHeight, lastGeom.top + lastGeom.height * 0.5);
      const footerProgress = smoothRange(0, lastGeom.height * 0.9, focusY - lastRowCenter);
      const targetFooterOpacity = 0.34 + footerProgress * 0.66;

      let nextFooterOpacity =
        currentFooterOpacity + (targetFooterOpacity - currentFooterOpacity) * dtLerp;
      if (Math.abs(targetFooterOpacity - nextFooterOpacity) <= 0.001) {
        nextFooterOpacity = targetFooterOpacity;
      } else {
        needsMoreFrames = true;
      }
      currentFooterOpacity = nextFooterOpacity;

      if (Math.abs(nextFooterOpacity - lastAppliedFooterOpacity) > 0.0005) {
        lastAppliedFooterOpacity = nextFooterOpacity;
        if (footerRef.current) {
          footerRef.current.style.opacity = nextFooterOpacity.toFixed(4);
        }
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

    const handleScroll = () => {
      startLoop();
    };

    const handleResize = () => {
      measureRows();
      startLoop();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startLoop();
    };

    measureRows();
    tick(performance.now());

    const resizeObserver = new ResizeObserver(() => {
      measureRows();
      startLoop();
    });
    resizeObserver.observe(listEl);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery.addEventListener?.('change', handleMotionChange);

    let disposed = false;
    document.fonts?.ready.then(() => {
      if (disposed) return;
      measureRows();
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
  }, []);

  return (
    <section
      id="avenues"
      aria-label="Eight Avenues of Service"
      className="relative z-20 w-full overflow-x-clip bg-black pt-16 pb-24 text-[#ECECE8] sm:pt-24 sm:pb-32"
    >
      {/* Centered Editorial Header */}
      <div
        ref={headerRef}
        className="mx-auto w-full max-w-4xl px-6 pb-12 text-center will-change-[opacity] sm:px-10 sm:pb-16 lg:pb-20"
      >
        <div className="inline-flex items-center justify-center gap-3">
          <span
            className="h-px w-8 bg-gradient-to-r from-transparent to-gold/55 sm:w-12"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold">
            ◆ &nbsp;Our Avenues
          </span>
          <span
            className="h-px w-8 bg-gradient-to-l from-transparent to-gold/55 sm:w-12"
            aria-hidden="true"
          />
        </div>

        <h2 className="mt-4 font-cormorant text-3xl font-light uppercase leading-[1.08] tracking-[0.08em] sm:text-4xl md:text-5xl">
          <span className="text-[#ECECE8]">Eight Avenues </span>
          <span className="text-gold">of Service</span>
        </h2>

        <p className="mx-auto mt-3 max-w-xl font-cormorant text-base italic tracking-wide text-[#ECECE8]/55 sm:text-lg">
          Eight pillars of fellowship, leadership, and lasting impact.
        </p>
      </div>

      {/* Stacked Scroll-Reveal Rows */}
      <div ref={listRef} className="relative w-full border-t border-gold/15">
        {HOMEPAGE_AVENUES.map((avenue, index) => (
          <Link
            key={avenue.slug}
            ref={(el) => {
              rowElsRef.current[index] = el;
            }}
            to={`/avenues/${avenue.slug}`}
            style={{ contain: 'layout style paint' }}
            className="group relative block w-full overflow-hidden border-b border-gold/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80"
          >
            {/* Full-Bleed Background Photograph Layer (cut-in/cut-out via eye shutters) */}
            <div
              ref={(el) => {
                bgRefs.current[index] = el;
              }}
              style={{ visibility: 'hidden', opacity: 0 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden will-change-[opacity]"
            >
              <div
                ref={(el) => {
                  imgRefs.current[index] = el;
                }}
                style={{ transform: 'translate3d(0, 0, 0) scale(1.09)' }}
                className="absolute -inset-y-12 inset-x-0 will-change-transform"
              >
                <img
                  src={avenue.image}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  style={{ objectPosition: avenue.objectPosition }}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Original moody dark scrims */}
              <div className="absolute inset-0 bg-black/45" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/60" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/65" />

              {/* Eye-open / eye-close black eyelid shutters parting from center */}
              <div
                ref={(el) => {
                  shutterTopRefs.current[index] = el;
                }}
                style={{ transform: 'translate3d(0, 0%, 0)' }}
                className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-[calc(50%+1px)] bg-black will-change-transform"
              />
              <div
                ref={(el) => {
                  shutterBottomRefs.current[index] = el;
                }}
                style={{ transform: 'translate3d(0, 0%, 0)' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[calc(50%+1px)] bg-black will-change-transform"
              />

              {/* Subtle active gold edge shimmer */}
              <div
                ref={(el) => {
                  edgeGlowRefs.current[index] = el;
                }}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 z-[6] will-change-[opacity]"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/65 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/65 to-transparent" />
              </div>
            </div>

            {/* Foreground Content Grid */}
            <div className="relative z-10 mx-auto grid min-h-[210px] w-full max-w-[1440px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-5 px-6 py-9 sm:min-h-[235px] sm:px-10 sm:py-11 md:grid-cols-[minmax(240px,40%)_1fr_84px] lg:min-h-[260px] lg:grid-cols-[minmax(280px,42%)_1fr_104px] lg:gap-10 lg:px-16 lg:py-12">
              {/* Left Column: Circular Number Badge + Description */}
              <div
                ref={(el) => {
                  metaRefs.current[index] = el;
                }}
                style={{ opacity: 0.24 }}
                className="col-span-2 order-2 flex items-start gap-4 pr-2 will-change-[opacity] md:col-span-1 md:order-1 md:pr-4 lg:gap-5 lg:pr-8"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/45 bg-gold/[0.06] font-mono text-[11px] tracking-wider tabular-nums text-gold sm:h-8 sm:w-8">
                  {avenue.number}
                </span>
                <p className="max-w-[290px] font-body text-xs font-light leading-[1.65] text-[#ECECE8] [text-shadow:0_1px_10px_rgba(0,0,0,0.85)] sm:text-[13px] md:max-w-[270px]">
                  {avenue.description}
                </p>
              </div>

              {/* Center Column: Title + Animated Underline */}
              <div className="col-span-1 order-1 min-w-0 md:order-2">
                <h3
                  ref={(el) => {
                    titleRefs.current[index] = el;
                  }}
                  style={{ opacity: 0.28, transform: 'translate3d(0, 6px, 0) scale(0.965)' }}
                  className="relative inline-block origin-left pb-2 font-cormorant text-[1.5rem] font-light uppercase leading-[1.08] tracking-[0.06em] text-gold [text-shadow:0_2px_16px_rgba(0,0,0,0.8)] will-change-[transform,opacity] sm:pb-2.5 sm:text-[1.95rem] md:text-[2.15rem] lg:text-[2.55rem] xl:text-[2.85rem]"
                >
                  {avenue.title}
                  <span
                    ref={(el) => {
                      underlineRefs.current[index] = el;
                    }}
                    aria-hidden="true"
                    style={{ transform: 'scaleX(0)', opacity: 0 }}
                    className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left bg-gold will-change-transform sm:h-[2px]"
                  />
                </h3>
              </div>

              {/* Right Column: Minimalist Arrow */}
              <div
                ref={(el) => {
                  arrowRefs.current[index] = el;
                }}
                aria-hidden="true"
                style={{ opacity: 0, transform: 'translate3d(-36px, 0, 0)' }}
                className="col-span-1 order-1 flex items-center justify-end justify-self-end will-change-[transform,opacity] md:order-3"
              >
                <svg
                  className="h-8 w-8 text-gold transition-transform duration-300 ease-out group-hover:translate-x-2 sm:h-10 sm:w-10 lg:h-12 lg:w-12"
                  viewBox="0 0 48 48"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 24H40M27 11L40 24L27 37"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Bottom Editorial Footer Block */}
      <div
        ref={footerRef}
        style={{ opacity: 0.34 }}
        className="mx-auto w-full max-w-[1440px] px-6 pt-16 will-change-[opacity] sm:px-10 sm:pt-20 lg:px-16 lg:pt-24"
      >
        <div className="max-w-xl">
          <p className="font-cormorant text-2xl font-light leading-[1.28] tracking-[0.02em] text-[#ECECE8]/55 sm:text-3xl lg:text-[2rem]">
            <span className="text-[#ECECE8]">
              Eight avenues united by one purpose—empowering UCSC undergraduates
            </span>{' '}
            to lead with empathy, craft, and <span className="text-gold">lasting impact.</span>
          </p>

          <div className="mt-7">
            <Link
              to="/avenues/club-service"
              className="group inline-flex items-center gap-3 rounded-full border border-gold/60 bg-gold/10 px-6 py-2.5 font-cormorant text-xs uppercase tracking-[0.22em] text-gold transition-colors duration-300 hover:bg-gold hover:text-black sm:text-sm"
            >
              <span>Explore Our Avenues</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Avenues;
