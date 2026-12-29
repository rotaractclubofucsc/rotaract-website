import { useEffect, useRef, useState } from 'react';
import { X as XIcon } from 'lucide-react';
import type { GalleryPhoto } from '../../lib/galleryData';

interface ScatteredGalleryShowcaseProps {
  photos: GalleryPhoto[];
  activeAlbum: string | null;
  onClearAlbum: () => void;
  onOpenPhoto: (photo: GalleryPhoto) => void;
}

interface PrintLayout {
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  parallaxRange: number;
  baseRot: number;
  rotDrift: number;
  swayAmp: number;
  isBg: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function ScatteredGalleryShowcase({
  photos,
  activeAlbum,
  onClearAlbum,
  onOpenPhoto
}: ScatteredGalleryShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mqMotion.matches);
    syncMotion();
    mqMotion.addEventListener('change', syncMotion);

    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      mqMotion.removeEventListener('change', syncMotion);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || photos.length === 0) return;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl) return;

    const count = photos.length;
    let items: PrintLayout[] = [];
    let stageW = 0;
    let stageH = 0;
    let scrollable = 1;
    let maxTravel = 1;

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let lastActiveIdx = -1;

    const readTarget = () => {
      const rect = sectionEl.getBoundingClientRect();
      targetProgress = clamp(-rect.top / scrollable, 0, 1);
    };

    const renderFrame = (p: number) => {
      const travel = p * maxTravel;
      let leadingIdx = 0;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        const it = items[i];
        if (!el || !it) continue;

        const nominalY = it.baseY - travel;
        const vNorm = clamp((nominalY + it.h * 0.5) / Math.max(1, stageH), -0.5, 1.5);
        const y = nominalY + (vNorm - 0.5) * it.parallaxRange;

        if (y <= stageH * 0.78) {
          leadingIdx = i;
        }

        if (y > stageH + 160 || y + it.h < -160) {
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
          continue;
        }

        const vPos = (y + it.h * 0.5) / Math.max(1, stageH);
        const swayX = Math.sin(vPos * Math.PI + i * 1.3) * it.swayAmp;
        const x = clamp(it.baseX + swayX, 10, Math.max(10, stageW - it.w - 10));
        const rot = it.baseRot + (vPos - 0.5) * it.rotDrift;
        const centerProx = 1 - Math.min(1, Math.abs(vPos - 0.5) * 1.9);
        const scale = (it.isBg ? 0.9 : 0.96) + centerProx * 0.06;
        const edgeFade = clamp(Math.min((stageH + 130 - y) / 140, (y + it.h + 130) / 140), 0, 1);
        const opacity = (it.isBg ? 0.88 : 1.0) * edgeFade;

        el.style.visibility = 'visible';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
      }

      // Scroll-linked center headline breathing (crisp through the entire showcase)
      if (headlineRef.current) {
        let hOpacity = 1;
        let hScale = 1;
        if (p < 0.05) {
          const t = p / 0.05;
          hOpacity = 0.45 + 0.55 * t;
          hScale = 0.95 + 0.05 * t;
        } else if (p > 0.9) {
          const t = (p - 0.9) / 0.1;
          hOpacity = 1 - 0.8 * t;
          hScale = 1.03 - 0.06 * t;
        } else {
          const t = (p - 0.05) / 0.85;
          hScale = 1.0 + 0.03 * t;
        }
        headlineRef.current.style.opacity = hOpacity.toFixed(3);
        headlineRef.current.style.transform = `scale(${hScale.toFixed(4)})`;
      }

      if (leadingIdx !== lastActiveIdx && counterRef.current) {
        lastActiveIdx = leadingIdx;
        counterRef.current.textContent = pad2(leadingIdx + 1);
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.03, p).toFixed(4)})`;
      }

      if (hintRef.current) {
        hintRef.current.style.opacity = String(Math.max(0, 1 - p * 18).toFixed(3));
      }
    };

    const tick = () => {
      rafId = 0;
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.0002) {
        currentProgress = targetProgress;
        renderFrame(currentProgress);
        return;
      }
      currentProgress += diff * 0.11;
      renderFrame(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const measure = () => {
      stageW = stageEl.clientWidth;
      stageH = stageEl.clientHeight;
      scrollable = Math.max(1, sectionEl.offsetHeight - window.innerHeight);

      const desktop = stageW >= 768;
      const unit = desktop
        ? clamp(stageW * 0.215, 195, 315)
        : clamp(stageW * 0.56, 175, 248);
      const edgeMargin = desktop ? Math.max(36, stageW * 0.04) : 16;

      const padX = desktop ? 28 : 16;
      const padY = desktop ? 56 : 48;
      const candidateOffsets = [0, 0.29, -0.29, 0.53, -0.53, 0.16, -0.16, 0.41, -0.41];
      const placed: PrintLayout[] = [];

      const collides = (x: number, y: number, w: number, h: number) => {
        const start = Math.max(0, placed.length - 12);
        for (let j = start; j < placed.length; j++) {
          const p = placed[j];
          const overlapX = x < p.baseX + p.w + padX && x + w + padX > p.baseX;
          const overlapY = y < p.baseY + p.h + padY && y + h + padY > p.baseY;
          if (overlapX && overlapY) return true;
        }
        return false;
      };

      const minClearY = (x: number, y: number, w: number) => {
        let safeY = y;
        const start = Math.max(0, placed.length - 12);
        for (let j = start; j < placed.length; j++) {
          const p = placed[j];
          const overlapX = x < p.baseX + p.w + padX && x + w + padX > p.baseX;
          if (overlapX && p.baseY + p.h + padY > safeY) {
            safeY = p.baseY + p.h + padY;
          }
        }
        return safeY;
      };

      let cursorY = stageH * 0.78;
      items = photos.map((photo, i) => {
        const isBg = i % 4 === 2;
        const sizeMult = (isBg ? 0.84 : 0.92) + (Math.sin(i * 4.13 + 1.1) * 0.5 + 0.5) * 0.24;

        let w: number;
        let h: number;
        if (photo.aspect === 'portrait') {
          w = unit * 0.86 * sizeMult;
          h = w * 1.28;
        } else if (photo.aspect === 'square') {
          w = unit * 0.98 * sizeMult;
          h = w * 1.04;
        } else {
          w = unit * 1.18 * sizeMult;
          h = w * 0.78;
        }

        const maxW = Math.max(120, stageW - 36);
        if (w > maxW) {
          const ratio = maxW / w;
          w *= ratio;
          h *= ratio;
        }
        const maxH = Math.max(160, stageH * 0.62);
        if (h > maxH) {
          const ratio = maxH / h;
          w *= ratio;
          h *= ratio;
        }

        if (i > 0) {
          const stepRatio =
            (desktop ? 0.22 : 0.34) + (Math.sin(i * 1.93 + 0.5) * 0.5 + 0.5) * 0.16;
          cursorY += stageH * stepRatio;
        }

        // Golden-ratio horizontal preference with collision-free candidate solver
        const golden = (i * 0.61803398875 + 0.14) % 1;
        const jitterX = Math.sin(i * 2.41 + 0.8) * 0.055;
        const availW = Math.max(0, stageW - edgeMargin * 2 - w);

        let chosenX = edgeMargin + clamp(golden + jitterX, 0.01, 0.99) * availW;
        let chosenY = cursorY;
        let foundClear = false;

        for (let c = 0; c < candidateOffsets.length; c++) {
          const rawNorm = ((golden + jitterX + candidateOffsets[c]) % 1 + 1) % 1;
          const xNorm = clamp(rawNorm, 0.01, 0.99);
          const candX = edgeMargin + xNorm * availW;
          if (!collides(candX, cursorY, w, h)) {
            chosenX = candX;
            chosenY = cursorY;
            foundClear = true;
            break;
          }
        }

        if (!foundClear) {
          let bestY = Number.POSITIVE_INFINITY;
          let bestX = chosenX;
          for (let c = 0; c < candidateOffsets.length; c++) {
            const rawNorm = ((golden + jitterX + candidateOffsets[c]) % 1 + 1) % 1;
            const xNorm = clamp(rawNorm, 0.01, 0.99);
            const candX = edgeMargin + xNorm * availW;
            const safeY = minClearY(candX, cursorY, w);
            if (safeY < bestY - 1) {
              bestY = safeY;
              bestX = candX;
            }
          }
          chosenX = bestX;
          chosenY = Number.isFinite(bestY) ? bestY : cursorY;
          cursorY = chosenY;
        }

        // Bounded local parallax keeps organic depth without allowing overtaking/covering
        const parallaxRange = isBg
          ? -(14 + ((i * 0.29) % 1) * 14)
          : 24 + ((i * 0.381966) % 1) * 20;
        const baseRot = Math.sin(i * 3.17 + 0.7) * 4.5;
        const rotDrift = (i % 2 === 0 ? 1 : -1) * (2.0 + ((i * 0.43) % 1) * 1.6);
        const swayAmp = desktop ? 6 + ((i * 0.53) % 1) * 5 : 4;

        const el = cardRefs.current[i];
        if (el) {
          el.style.width = `${Math.round(w)}px`;
          el.style.height = `${Math.round(h)}px`;
          el.style.zIndex = isBg ? '5' : String(20 + (i % 5));
        }

        const item: PrintLayout = {
          w,
          h,
          baseX: chosenX,
          baseY: chosenY,
          parallaxRange,
          baseRot,
          rotDrift,
          swayAmp,
          isBg
        };
        placed.push(item);
        return item;
      });

      maxTravel = Math.max(
        1,
        ...items.map((it) => it.baseY + it.h + Math.abs(it.parallaxRange) + 120)
      );

      readTarget();
      currentProgress = targetProgress;
      renderFrame(currentProgress);
    };

    const onScroll = () => {
      const rect = sectionEl.getBoundingClientRect();
      const nextTarget = clamp(-rect.top / scrollable, 0, 1);
      if (
        (rect.bottom < -350 || rect.top > window.innerHeight + 350) &&
        Math.abs(nextTarget - currentProgress) < 0.0005
      ) {
        targetProgress = nextTarget;
        return;
      }
      targetProgress = nextTarget;
      scheduleTick();
    };

    measure();

    const ro = new ResizeObserver(() => measure());
    ro.observe(sectionEl);
    ro.observe(stageEl);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [photos, reducedMotion, isMobile]);

  const eyebrowLabel = activeAlbum
    ? `ALBUM · ${activeAlbum.toUpperCase()}`
    : 'ROTARACT UCSC · ARCHIVE';

  if (photos.length === 0) {
    return (
      <section
        id="photo-collection"
        className="flex min-h-[70vh] scroll-mt-20 flex-col items-center justify-center bg-[#080809] px-6 py-24 text-center text-white"
      >
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.34em] text-[#C5A047]">
          {eyebrowLabel}
        </p>
        <h2 className="mt-4 font-cormorant text-4xl font-light uppercase tracking-[0.06em] sm:text-5xl">
          No photographs in this album yet.
        </h2>
        <button
          type="button"
          onClick={onClearAlbum}
          className="mt-8 rounded-full border border-[#C5A047] bg-[#C5A047] px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          Show all moments
        </button>
      </section>
    );
  }

  if (reducedMotion) {
    return (
      <section
        id="photo-collection"
        className="relative scroll-mt-20 bg-[#080809] px-6 py-24 text-white md:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.34em] text-[#C5A047]">
              {eyebrowLabel}
            </p>
            <h2 className="mt-3 font-cormorant text-5xl font-semibold uppercase leading-[0.94] tracking-[0.06em] text-[#F4F2EC] sm:text-7xl">
              Moments of <span className="text-[#C5A047]">Service</span>
            </h2>
            <p className="mt-4 font-cormorant text-base italic tracking-wide text-white/55 sm:text-lg">
              “Every frame preserves a story in its true colours.”
            </p>
            {activeAlbum && (
              <button
                type="button"
                onClick={onClearAlbum}
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#C5A047]/50 bg-[#C5A047]/10 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#C5A047] transition hover:bg-[#C5A047] hover:text-black"
              >
                <span>Show All</span>
                <XIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => {
              const tilt = index % 2 === 0 ? '-rotate-2' : 'rotate-2';
              const aspect =
                photo.aspect === 'portrait'
                  ? 'aspect-[3/4]'
                  : photo.aspect === 'square'
                    ? 'aspect-square'
                    : 'aspect-[4/3]';
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => onOpenPhoto(photo)}
                  className={`group block text-left transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 focus:outline-none ${tilt}`}
                >
                  <div className="flex flex-col rounded-[4px] bg-[#F3F0E6] p-2.5 pb-3 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.9)] ring-1 ring-black/15 group-hover:ring-2 group-hover:ring-[#C5A047]">
                    <div className={`w-full overflow-hidden rounded-[2px] bg-[#161513] ${aspect}`}>
                      <img
                        loading={index < 4 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        src={photo.image}
                        alt={`${photo.event}: ${photo.caption}`}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#1A1815]/75">
                        {photo.event}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] tracking-[0.14em] text-[#9A7828]">
                        {pad2(index + 1)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const stepPx = isMobile ? 220 : 240;
  const runwayHeight = `calc(100vh + ${Math.max(1100, photos.length * stepPx)}px)`;

  return (
    <section
      id="photo-collection"
      ref={sectionRef}
      style={{ height: runwayHeight }}
      className="relative scroll-mt-0 overflow-x-clip bg-[#080809] text-white"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-[100dvh] min-h-[600px] w-full items-center justify-center overflow-hidden bg-[#080809]"
      >
        {/* Atmospheric radial ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(197,160,71,0.08)_0%,rgba(8,8,9,0)_65%)]"
        />
        {/* Seamless top & bottom vignette fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[26] h-24 bg-gradient-to-b from-[#080809] via-[#080809]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[26] h-24 bg-gradient-to-t from-[#080809] via-[#080809]/45 to-transparent"
        />

        {/* Pinned Center Display Headline (background prints glide behind, foreground prints glide over) */}
        <div
          ref={headlineRef}
          className="pointer-events-none relative z-10 select-none px-6 text-center will-change-[transform,opacity]"
        >
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.34em] text-[#C5A047]">
            {eyebrowLabel}
          </p>
          <h2 className="mt-4 font-cormorant text-5xl font-semibold uppercase leading-[0.94] tracking-[0.06em] sm:text-7xl md:text-8xl lg:text-[7.5rem] xl:text-[8.5rem]">
            <span className="block text-[#F4F2EC]">Moments of</span>
            <span className="block text-[#C5A047] drop-shadow-[0_0_40px_rgba(197,160,71,0.22)]">
              Service
            </span>
          </h2>
          <p className="mt-4 font-cormorant text-base italic tracking-wide text-white/55 sm:text-lg">
            “Every frame preserves a story in its true colours.”
          </p>
        </div>

        {/* Scattered Archival Matte Prints (100% Original Vivid Colors) */}
        {photos.map((photo, index) => (
          <article
            key={photo.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              visibility: 'hidden',
              willChange: 'transform, opacity'
            }}
          >
            <button
              type="button"
              onClick={() => onOpenPhoto(photo)}
              aria-label={`View photo: ${photo.event}`}
              className="group block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A047]"
            >
              <div className="flex h-full w-full flex-col rounded-[4px] bg-[#F3F0E6] p-2 pb-2.5 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.9)] ring-1 ring-black/15 transition-all duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.04] group-hover:ring-2 group-hover:ring-[#C5A047] sm:p-2.5 sm:pb-3">
                <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-[2px] bg-[#161513]">
                  <img
                    loading={index < 4 ? 'eager' : 'lazy'}
                    fetchPriority={index < 2 ? 'high' : 'auto'}
                    decoding="async"
                    draggable={false}
                    src={photo.image}
                    alt={`${photo.event}: ${photo.caption}`}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                  <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#1A1815]/75">
                    {photo.event}
                  </span>
                  <span className="shrink-0 font-mono text-[9px] tracking-[0.14em] text-[#9A7828]">
                    {pad2(index + 1)}
                  </span>
                </div>
              </div>
            </button>
          </article>
        ))}

        {/* Active Album Pill (shown only when viewing a specific album) */}
        {activeAlbum && (
          <div className="pointer-events-auto absolute left-6 top-24 z-30 flex items-center gap-3 rounded-full border border-[#C5A047]/45 bg-[#080809]/80 px-4 py-2 backdrop-blur-md sm:left-10">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/80">
              Album: <span className="text-[#C5A047]">{activeAlbum}</span>
            </span>
            <button
              type="button"
              onClick={onClearAlbum}
              className="inline-flex items-center gap-1 rounded-full bg-[#C5A047] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-black transition hover:bg-white"
            >
              <span>Show All</span>
              <XIcon className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Right-edge vertical frame index & progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2.5 sm:right-8"
        >
          <span
            ref={counterRef}
            className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#C5A047]"
          >
            01
          </span>
          <div className="relative h-24 w-[2px] overflow-hidden rounded-full bg-white/15">
            <div
              ref={progressBarRef}
              style={{ transform: 'scaleY(0.03)', transformOrigin: 'top center' }}
              className="absolute inset-0 bg-[#C5A047]"
            />
          </div>
          <span className="font-mono text-[10px] tracking-[0.16em] text-white/45">
            {pad2(photos.length)}
          </span>
        </div>

        {/* Bottom-center fade-out scroll cue */}
        <p
          ref={hintRef}
          className="pointer-events-none absolute bottom-7 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.26em] text-white/50"
        >
          Scroll to drift through memories ↓
        </p>
      </div>
    </section>
  );
}
