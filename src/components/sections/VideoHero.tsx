import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { NAV_LINKS } from '../../lib/data';
import { AVENUE_DETAILS } from '../../lib/impactData';
import { GALLERY_PHOTOS } from '../../lib/galleryData';
import { StaggeredMenu } from '../StaggeredMenu';
import DriftWall from './DriftWall';

export function VideoHero() {
  const heroVisibleZoneRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [portalOnCream, setPortalOnCream] = useState(false);
  const [avenuesOpen, setAvenuesOpen] = useState(false);
  const avenuesTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleAvenuesMouseEnter = () => {
    if (avenuesTimeoutRef.current) clearTimeout(avenuesTimeoutRef.current);
    setAvenuesOpen(true);
  };

  const handleAvenuesMouseLeave = () => {
    avenuesTimeoutRef.current = setTimeout(() => {
      setAvenuesOpen(false);
    }, 180);
  };

  // Track page scroll for progressive blur and darkening
  const { scrollY } = useScroll();

  // Scroll transforms: as user scrolls down, video blurs and overlay darkens
  const blurAmount = useTransform(scrollY, [0, 550], [0, 14]);
  const brightnessAmount = useTransform(scrollY, [0, 550], [92, 50]);
  const videoFilter = useTransform(
    [blurAmount, brightnessAmount],
    (values: (string | number)[]) =>
      `blur(${values[0]}px) brightness(${values[1]}%) contrast(105%) grayscale(50%)`
  );

  const overlayOpacity = useTransform(scrollY, [0, 550], [0.18, 0.82]);
  const bottomScrimOpacity = useTransform(scrollY, [0, 320], [1, 0]);

  // Include all NAV_LINKS so Blog is in navigation
  const heroNavLinks = NAV_LINKS;
  const mobileMenuItems = heroNavLinks.map((link) => ({
    label: link.label,
    ariaLabel: `Go to ${link.label}`,
    link: link.label === 'Avenues' ? '/avenues/club-service' : link.href,
  }));

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      if (video.readyState >= 2) {
        setVideoReady(true);
      }
      video.play().catch(() => {
        // Autoplay may be restricted until interaction
      });
    }

    const zone = heroVisibleZoneRef.current;
    const backdrop = backdropRef.current;
    if (!zone || !backdrop || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          backdrop.style.visibility = 'visible';
          videoRef.current?.play().catch(() => {
            // Autoplay may be restricted until interaction
          });
        } else {
          videoRef.current?.pause();
          backdrop.style.visibility = 'hidden';
        }
      },
      { rootMargin: '80px 0px 80px 0px' }
    );

    observer.observe(zone);
    return () => observer.disconnect();
  }, []);

  return (
    <div id="new-hero-container" className="relative w-full bg-black text-white">
      {/* ── FIXED BACKGROUND VIDEO & PROGRESSIVE OVERLAYS ────────────────── */}
      <div ref={backdropRef} className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div className="relative h-full w-full" style={{ filter: videoFilter }}>
          {/* Instant sharp poster frame visible from 0ms while video buffers; hidden once playing */}
          <img
            src="/assets/video-poster.jpg"
            alt=""
            aria-hidden="true"
            decoding="sync"
            fetchPriority="high"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              videoReady ? 'opacity-0 pointer-events-none' : 'opacity-95'
            }`}
          />
          <video
            ref={videoRef}
            src="/assets/video.mp4"
            poster="/assets/video-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => {
              setVideoReady(true);
              videoRef.current?.play().catch(() => {
                // Autoplay may be restricted until interaction
              });
            }}
            onPlaying={() => setVideoReady(true)}
            onCanPlay={() => {
              videoRef.current?.play().catch(() => {
                // Autoplay may be restricted until interaction
              });
            }}
            className={`relative z-[1] h-full w-full object-cover transition-opacity duration-500 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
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

        {/* Hero bottom gradient for initial title legibility; fades out seamlessly on scroll */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: bottomScrimOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-60 bg-gradient-to-t from-black/80 via-black/35 to-transparent sm:h-72"
        />
      </div>

      <header className="fixed top-0 inset-x-0 z-40 flex w-full items-center justify-between px-6 py-4 pointer-events-auto sm:px-12 sm:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
        />
        {/* Top-Left: Rotaract White Logo (Balanced medium size) */}
        <Link to="/" className="hidden items-center gap-3 transition-transform duration-300 hover:scale-105 md:flex">
          <img
            src="/Logo-White-1.png"
            alt="Rotaract Club of UCSC Logo"
            className={`h-12 w-auto object-contain sm:h-14 md:h-16 drop-shadow-sm transition-[filter] duration-300 ${portalOnCream ? 'brightness-0' : 'brightness-0 invert'
              }`}
          />
        </Link>

        {/* Top-Right: Editorial Nav Bar (Links hover to gold rgb(197, 160, 71)) */}
        <nav className="hidden items-center gap-8 md:flex">
          <ul
            className={`flex items-center gap-8 font-cormorant text-base tracking-[0.2em] uppercase transition-colors duration-300 ${portalOnCream ? 'text-ink/80' : 'text-white/90'
              }`}
          >
            {heroNavLinks.map((link) => {
              const isAvenues = link.label.toLowerCase() === 'avenues';

              if (isAvenues) {
                return (
                  <li
                    key={link.href}
                    className="relative"
                    onMouseEnter={handleAvenuesMouseEnter}
                    onMouseLeave={handleAvenuesMouseLeave}
                  >
                    <button
                      type="button"
                      onClick={() => setAvenuesOpen((open) => !open)}
                      aria-expanded={avenuesOpen}
                      className="inline-flex items-center gap-1.5 font-cormorant text-base uppercase tracking-[0.2em] text-white/90 transition-colors duration-200 hover:text-[#C5A047]"
                    >
                      <span>{link.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${avenuesOpen ? 'rotate-180 text-[#C5A047]' : ''
                          }`}
                      />
                    </button>

                    {/* 9 Avenues Dropdown Menu on Hover */}
                    <AnimatePresence>
                      {avenuesOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.97 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          className="absolute left-1/2 top-full z-50 mt-2.5 w-60 -translate-x-1/2 overflow-hidden rounded-xl border border-[#C5A047]/30 bg-black/95 p-1.5 shadow-2xl backdrop-blur-2xl"
                        >
                          <div className="grid gap-0.5">
                            {AVENUE_DETAILS.map((avenue) => (
                              <Link
                                key={avenue.slug}
                                to={`/avenues/${avenue.slug}`}
                                onClick={() => setAvenuesOpen(false)}
                                className="group flex items-center rounded-lg px-3 py-1.5 font-cormorant text-sm tracking-wider uppercase text-white/85 transition-colors hover:bg-white/10 hover:text-[#C5A047]"
                              >
                                <span className="truncate">{avenue.title}</span>
                              </Link>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              }

              return (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="transition-colors duration-200 text-white/90 hover:text-[#C5A047]"
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Minimal Hamburger Icon */}
        </nav>

      </header>
      <StaggeredMenu
        className="md:hidden"
        items={mobileMenuItems}
        socialItems={[
          { label: 'Instagram', link: 'https://www.instagram.com/rac_ucsc/' },
          { label: 'Facebook', link: 'https://www.facebook.com/RotaractUCSC/' },
          { label: 'LinkedIn', link: 'https://lk.linkedin.com/company/rotaractucsc' },
        ]}
      />

      <div ref={heroVisibleZoneRef}>
        {/* ── SECTION 1: HERO VIEWPORT ──────────────────────────────────────── */}
        <section
          id="hero-intro"
          aria-label="Rotaract Club of UCSC Introduction"
          className="relative z-20 flex min-h-screen w-full flex-col justify-end px-6 pb-6 sm:px-12 sm:pb-8 md:pb-10"
        >
          <div className="relative z-10 max-w-4xl">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="select-none font-cormorant text-3xl font-semibold uppercase leading-[1.1] tracking-[0.09em] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.85),0_1px_4px_rgba(0,0,0,0.9)] sm:text-4xl md:text-5xl lg:text-[4.25rem]"
            >
              Rotaract Club of<br />
              <span
                style={{ color: '#DFBC5E' }}
                className="font-bold [text-shadow:0_2px_20px_rgba(0,0,0,0.92),0_0_24px_rgba(197,160,71,0.3)]"
              >
                UCSC
              </span>
            </motion.h1>
          </div>
        </section>


        {/* ── SECTION 2: WHAT WE DO (Scroll-Down Placeholder Section) ───────── */}
        <section
          id="what-we-do-placeholder"
          aria-label="What We Do — Rotaract Club of UCSC"
          className="relative z-20 flex min-h-screen w-full items-center px-6 py-28 sm:px-12 lg:py-36"
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
              {/* Left Column: Typography & Subtitles (red watermark removed) */}
              <div className="relative lg:col-span-7">
                {/* Foreground Title */}
                <h2 className="relative z-10 font-cormorant text-3xl font-light uppercase leading-[1.1] tracking-[0.09em] text-white sm:text-4xl md:text-5xl lg:text-[4.25rem]">
                  What We <span style={{ color: 'rgb(197, 160, 71)' }} className="font-normal">Do</span>
                </h2>

                <p className="relative z-10 mt-3 font-cormorant text-sm uppercase tracking-[0.24em] text-white/60 sm:text-base">
                  About Rotaract Club of UCSC
                </p>

                {/* Catchphrase Lines */}
                <div className="relative z-10 mt-10 space-y-2 font-cormorant text-2xl font-light tracking-wide text-white/90 sm:text-3xl">
                  <p>Service with purpose and conviction.</p>
                  <p>Creating ripples far beyond our campus.</p>
                </div>
              </div>

              {/* Right Column: Editorial Paragraph & CTA Button */}
              <div className="flex flex-col items-start space-y-6 lg:col-span-5 lg:pt-16">
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/50">
                  About
                </span>

                <p className="font-body text-base font-light leading-relaxed text-white/85 sm:text-lg">
                  Rotaract Club of UCSC brings together passionate students, innovators, and changemakers dedicated to sustainable impact. Through our core avenues of service, we channel youthful energy into structured action—championing youth leadership, community welfare, and digital literacy across the nation.
                </p>

                <p className="font-body text-sm font-light leading-relaxed text-white/65">
                  Beyond campus boundaries, our initiatives foster international fellowship, professional acumen, and enduring connections that empower the next generation of societal leaders.
                </p>

                {/* Action Button with Red Diamond (matching reference button) */}
                <div className="pt-4">
                  <Link
                    to="/projects"
                    className="group inline-flex items-center gap-3 border border-white bg-white px-7 py-3.5 font-cormorant text-sm uppercase tracking-[0.22em] text-black transition-all duration-300 hover:bg-transparent hover:text-white"
                  >
                    <span>Discover Our Initiatives</span>
                    <span className="text-red-600 transition-transform duration-300 group-hover:translate-x-1">
                      ♦
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ── SECTION 3: RACUCSC ZOOM-THROUGH TRANSITION ───────────────────── */}
      <RacUcscPortalSection onCreamChange={setPortalOnCream} />
    </div>
  );
}

const DRIFT_WALL_ITEMS = GALLERY_PHOTOS.slice(0, 8).map((photo, index) => ({
  image: `/assets/gallery/drift/tile-${index + 1}.jpg`,
  title: photo.event,
}));

const PORTAL_GLYPHS = ['R', 'A', 'C', 'U', 'C', 'S', 'C'];

const smoothRange = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function createNoiseTileCanvas(): HTMLCanvasElement | null {
  try {
    const tile = document.createElement('canvas');
    const size = 140;
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext('2d');
    if (!ctx) return null;
    const imgData = ctx.createImageData(size, size);
    const buffer = new Uint32Array(imgData.data.buffer);
    for (let i = 0; i < buffer.length; i++) {
      const shade = (Math.random() * 255) | 0;
      const alpha = (Math.random() * 48 + 16) | 0;
      buffer[i] = (alpha << 24) | (shade << 16) | (shade << 8) | shade;
    }
    ctx.putImageData(imgData, 0, 0);
    return tile;
  } catch {
    return null;
  }
}

function RacUcscPortalSection({
  onCreamChange,
}: {
  onCreamChange: (visible: boolean) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const portalCanvasRef = useRef<HTMLCanvasElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const prevCreamRef = useRef<boolean>(false);
  const onCreamChangeRef = useRef(onCreamChange);
  onCreamChangeRef.current = onCreamChange;

  useEffect(() => {
    const containerEl = containerRef.current;
    const stageEl = stageRef.current;
    const canvasEl = portalCanvasRef.current;
    if (!containerEl || !stageEl || !canvasEl) return;

    const ctx = canvasEl.getContext('2d', { alpha: true });
    if (!ctx) return;

    const noiseTile = createNoiseTileCanvas();
    const noisePattern = noiseTile ? ctx.createPattern(noiseTile, 'repeat') : null;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let stageW = 1;
    let stageH = 1;
    let dpr = 1;
    let containerHeight = 1;

    // Cached typography layout for the 7 glyphs
    let baseFontSize = 120;
    let glyphX = new Float32Array(PORTAL_GLYPHS.length);
    let originX = 0;
    let originY = 0;

    const measureTypography = () => {
      baseFontSize = Math.max(72, Math.min(184, stageW * 0.14));
      const tracking = -baseFontSize * 0.045;
      ctx.font = `600 ${baseFontSize}px "Cormorant Infant", Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      const glyphW = PORTAL_GLYPHS.map((ch) => ctx.measureText(ch).width);
      const totalW =
        glyphW.reduce((sum, gw) => sum + gw, 0) + tracking * (PORTAL_GLYPHS.length - 1);
      let cursorX = (stageW - totalW) * 0.5;
      for (let i = 0; i < PORTAL_GLYPHS.length; i++) {
        glyphX[i] = cursorX;
        cursorX += glyphW[i] + tracking;
      }
      // Focal point sits inside the thick left stem of the second 'C' (index 4)
      originX = glyphX[4] + glyphW[4] * 0.19;
      originY = stageH * 0.5;
    };

    const resizeCanvas = () => {
      const rect = stageEl.getBoundingClientRect();
      stageW = Math.max(1, Math.round(rect.width));
      stageH = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasEl.width = Math.round(stageW * dpr);
      canvasEl.height = Math.round(stageH * dpr);
      containerHeight = containerEl.offsetHeight || 1;
      measureTypography();
    };

    const drawPortal = (scale: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      // Cream backdrop
      ctx.fillStyle = '#ECECE8';
      ctx.fillRect(0, 0, stageW, stageH);

      // Tactile film grain overlay
      if (noisePattern) {
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = noisePattern;
        ctx.fillRect(0, 0, stageW, stageH);
        ctx.globalAlpha = 1;
      }

      // Vector cutout text rendered at 1x viewport resolution (razor-sharp at any scale)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.font = `600 ${baseFontSize}px "Cormorant Infant", Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      ctx.save();
      ctx.translate(originX, originY);
      ctx.scale(scale, scale);
      ctx.translate(-originX, -originY);
      for (let i = 0; i < PORTAL_GLYPHS.length; i++) {
        ctx.fillText(PORTAL_GLYPHS[i], glyphX[i], originY);
      }
      ctx.restore();
    };

    let currentP = 0;
    let lastAppliedP = -1;
    let rafId = 0;
    let lastTime = 0;

    const applyProgress = (p: number) => {
      const clamped = p < 0 ? 0 : p > 1 ? 1 : p;

      // Perceptually uniform exponential zoom: 1x -> 40x
      const zoomT = smoothRange(0.03, 0.7, clamped);
      const scale = Math.pow(40, zoomT);

      // Cream canvas opacity (skip redrawing once faded out)
      const canvasAlpha = 1 - smoothRange(0.52, 0.74, clamped);
      if (canvasAlpha <= 0.002) {
        canvasEl.style.opacity = '0';
        canvasEl.style.visibility = 'hidden';
      } else {
        canvasEl.style.visibility = 'visible';
        canvasEl.style.opacity = canvasAlpha.toFixed(4);
        drawPortal(scale);
      }

      // GPU-composited scrim fading completely clear once gallery opens
      if (scrimRef.current) {
        const scrimOpacity = 0.55 * (1 - smoothRange(0.42, 0.72, clamped));
        scrimRef.current.style.opacity = scrimOpacity.toFixed(4);
      }

      // Bottom gallery heading / link reveal
      if (chromeRef.current) {
        const chromeOpacity = smoothRange(0.58, 0.75, clamped);
        chromeRef.current.style.opacity = chromeOpacity.toFixed(4);
      }

      // Notify header logo contrast switch only on threshold crossing
      const isCream = clamped > 0.01 && clamped < 0.66;
      if (isCream !== prevCreamRef.current) {
        prevCreamRef.current = isCream;
        onCreamChangeRef.current(isCream);
      }
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Single DOM geometry read per frame
      const rectTop = containerEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const maxScroll = Math.max(1, containerHeight - vh);
      const rawP = Math.max(0, Math.min(1, -rectTop / maxScroll));

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-16 * dt);
      let nextP = currentP + (rawP - currentP) * dtLerp;
      let needsMoreFrames = false;

      if (Math.abs(rawP - nextP) <= 0.0004) {
        nextP = rawP;
      } else {
        needsMoreFrames = true;
      }

      currentP = nextP;

      if (Math.abs(nextP - lastAppliedP) > 0.0002) {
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

    const handleScroll = () => {
      startLoop();
    };

    const handleResize = () => {
      resizeCanvas();
      lastAppliedP = -1;
      applyProgress(currentP);
      startLoop();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startLoop();
    };

    resizeCanvas();
    tick(performance.now());

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
      lastAppliedP = -1;
      applyProgress(currentP);
      startLoop();
    });
    resizeObserver.observe(stageEl);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery.addEventListener?.('change', handleMotionChange);

    let disposed = false;
    document.fonts?.ready.then(() => {
      if (disposed) return;
      measureTypography();
      lastAppliedP = -1;
      applyProgress(currentP);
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
    <div
      ref={containerRef}
      id="racucsc-zoom-container"
      className="relative z-30 h-[290vh] w-full"
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-black"
      >
        <div className="absolute inset-0 z-10 overflow-hidden bg-black">
          <DriftWall
            items={DRIFT_WALL_ITEMS}
            columns={4}
            tileWidth={280}
            tileHeight={188}
            gap={18}
            tilt={16}
            turn={-14}
            perspective={1200}
            depth={120}
            speed={42}
            direction="up"
            variance={0.45}
            parallax={0}
            offsetX={-120}
            lift={64}
            fade={0.25}
            dim={0.55}
            overlayColor="#060010"
            radius={0}
            roll={0}
            pauseOnHover={false}
            interactive={false}
            hoverReveal={true}
            grayscale={true}
          />
        </div>

        {/* Lightweight GPU-composited dark scrim fading open during zoom */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          style={{ opacity: 0.55 }}
          className="pointer-events-none absolute inset-0 z-[15] bg-black will-change-[opacity]"
        />

        {/* Vector-sharp 1x viewport Canvas 2D cutout; zero GPU tile artifacts */}
        <canvas
          ref={portalCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full will-change-[opacity]"
        />

        {/* Gallery chrome appears after the camera has flown through the C */}
        <div
          ref={chromeRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent px-6 pb-10 will-change-[opacity] sm:px-12"
        >
          <div className="pointer-events-auto mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/55">
                Moments & Impact
              </span>
              <h3 className="mt-1 font-cormorant text-3xl font-light uppercase tracking-[0.08em] text-white sm:text-4xl">
                Rotaract Gallery
              </h3>
            </div>
            <Link
              to="/gallery"
              className="group inline-flex items-center gap-2 font-cormorant text-sm uppercase tracking-[0.2em] text-white/80 transition-colors hover:text-[rgb(197,160,71)]"
            >
              <span>View Full Gallery</span>
              <span className="text-[rgb(197,160,71)] transition-transform duration-300 group-hover:translate-x-1">
                ♦
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}




