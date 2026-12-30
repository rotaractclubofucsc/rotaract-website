import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform
} from 'framer-motion';
import { EDITION_PLATES } from './newspaperTheme';
import { useNewspaper } from './NewspaperContext';

/* ── 1. Printer Registration Crop Marks ─────────────────────────────────── */
export function CropMarks() {
  const stroke = 'var(--np-rule-strong)';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Top-Left */}
      <span className="absolute left-2 top-2 h-3 w-3 border-l border-t" style={{ borderColor: stroke }} />
      {/* Top-Right */}
      <span className="absolute right-2 top-2 h-3 w-3 border-r border-t" style={{ borderColor: stroke }} />
      {/* Bottom-Left */}
      <span className="absolute bottom-2 left-2 h-3 w-3 border-b border-l" style={{ borderColor: stroke }} />
      {/* Bottom-Right */}
      <span className="absolute bottom-2 right-2 h-3 w-3 border-b border-r" style={{ borderColor: stroke }} />
    </div>
  );
}

/* ── 2. Top CMYK / Category Registration Bar ────────────────────────────── */
interface RegistrationBarProps {
  activeKey: string;
  onSelect: (category: string, key: string) => void;
}

export function RegistrationBar({ activeKey, onSelect }: RegistrationBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 sm:gap-3" style={{ borderColor: 'var(--np-rule)' }}>
      <div className="flex flex-wrap items-start gap-1 sm:gap-1.5">
        {EDITION_PLATES.map((plate) => {
          const isActive = plate.key === activeKey;
          return (
            <button
              key={plate.key}
              type="button"
              onClick={() => onSelect(plate.category, plate.key)}
              className="group flex flex-col items-start text-left focus:outline-none"
            >
              <span
                className={`block h-3.5 w-[44px] transition-all duration-200 sm:h-[18px] sm:w-[70px] ${
                  isActive ? '' : 'np-plate-halftone opacity-75 group-hover:opacity-100'
                }`}
                style={{
                  backgroundColor: isActive ? plate.color : 'transparent',
                  color: plate.color,
                  border: `1px solid ${isActive ? plate.color : 'rgba(232,227,213,0.18)'}`
                }}
              />
              <span
                className="mt-1 font-np-mono text-[8px] font-medium uppercase tracking-[0.08em] transition-colors sm:text-[10px] sm:tracking-[0.12em]"
                style={{ color: isActive ? 'var(--np-ink)' : 'var(--np-ink-faint)' }}
              >
                {plate.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Circular Printer Registration Crosshair */}
      <div
        aria-hidden="true"
        className="hidden h-7 w-7 items-center justify-center sm:flex"
        style={{ color: 'var(--np-ink-muted)' }}
      >
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <circle cx="14" cy="14" r="6" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="14" y1="2" x2="14" y2="26" stroke="currentColor" strokeWidth="1.1" />
          <line x1="2" y1="14" x2="26" y2="14" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </div>
    </div>
  );
}

/* ── 3. CMYK Misregistration-to-Register Text Effect ────────────────────── */
interface CmykRegisterTextProps {
  children: ReactNode;
  className?: string;
  mode?: 'inView' | 'scroll';
  delay?: number;
}

export function CmykRegisterText({
  children,
  className = '',
  mode = 'inView',
  delay = 0
}: CmykRegisterTextProps) {
  const { motionEnabled } = useNewspaper();
  const hostRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(hostRef, { once: true, amount: 0.35 });

  const { scrollYProgress } = useScroll({
    target: hostRef,
    offset: ['start end', 'center 0.56']
  });

  const cyanXScroll = useTransform(scrollYProgress, [0, 0.85, 1], [-7, -0.5, 0]);
  const magXScroll = useTransform(scrollYProgress, [0, 0.85, 1], [7, 0.5, 0]);
  const ghostOpacityScroll = useTransform(scrollYProgress, [0, 0.72, 1], [0.78, 0.28, 0]);

  if (!motionEnabled) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span ref={hostRef} className={`relative inline-block ${className}`}>
      {mode === 'scroll' ? (
        <>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none"
            style={{ color: '#66C3E5', x: cyanXScroll, y: -1.2, opacity: ghostOpacityScroll }}
          >
            {children}
          </motion.span>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none"
            style={{ color: '#E88CAB', x: magXScroll, y: 1.2, opacity: ghostOpacityScroll }}
          >
            {children}
          </motion.span>
          <span className="relative z-[1]">{children}</span>
        </>
      ) : (
        <>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none"
            style={{ color: '#66C3E5' }}
            initial={{ x: -5.5, y: -1.4, opacity: 0.82 }}
            animate={inView ? { x: 0, y: 0, opacity: 0 } : { x: -5.5, y: -1.4, opacity: 0.82 }}
            transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.span>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none"
            style={{ color: '#E88CAB' }}
            initial={{ x: 5.5, y: 1.4, opacity: 0.82 }}
            animate={inView ? { x: 0, y: 0, opacity: 0 } : { x: 5.5, y: 1.4, opacity: 0.82 }}
            transition={{ duration: 0.72, delay: delay + 0.04, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.span>
          <motion.span
            className="relative z-[1]"
            initial={{ opacity: 0.45 }}
            animate={inView ? { opacity: 1 } : { opacity: 0.45 }}
            transition={{ duration: 0.55, delay }}
          >
            {children}
          </motion.span>
        </>
      )}
    </span>
  );
}

/* ── 4. CMYK Horizontal Typesetter Bar-to-Text Reveal ───────────────────── */
interface TypesetterTextProps {
  text: string;
  className?: string;
  lines?: number;
  seed?: string;
  dateline?: string;
  delay?: number;
}

const SWATCHES = ['#66C3E5', '#E88CAB', '#EAE06A', '#E8E3D5'];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function TypesetterText({
  text,
  className = '',
  lines = 4,
  seed = 'ucsc',
  dateline,
  delay = 0
}: TypesetterTextProps) {
  const { motionEnabled } = useNewspaper();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });

  const bars = useMemo(() => {
    const base = hashString(seed + text.slice(0, 12));
    return Array.from({ length: lines }, (_, row) => {
      const segments: { widthPct: number; color: string }[] = [];
      let remaining = row === lines - 1 ? 68 : 98;
      let segIdx = 0;
      while (remaining > 8) {
        const rand = (base + row * 31 + segIdx * 17) % 100;
        const w = Math.min(remaining, 14 + (rand % 24));
        segments.push({
          widthPct: w,
          color: SWATCHES[(rand + row + segIdx) % SWATCHES.length]
        });
        remaining -= w + 2.5;
        segIdx++;
      }
      return segments;
    });
  }, [lines, seed, text]);

  if (!motionEnabled) {
    return (
      <p className={className}>
        {dateline && (
          <strong className="mr-1.5 font-np-mono text-[0.76em] font-semibold uppercase tracking-[0.1em]">
            {dateline}.
          </strong>
        )}
        {text}
      </p>
    );
  }

  return (
    <div ref={ref} className="relative">
      {/* Underlying text revealed via horizontal clip-path sweep */}
      <motion.p
        className={className}
        initial={{ opacity: 0.08, clipPath: 'inset(0 100% 0 0)' }}
        animate={
          inView
            ? { opacity: 1, clipPath: 'inset(0 0% 0 0)' }
            : { opacity: 0.08, clipPath: 'inset(0 100% 0 0)' }
        }
        transition={{ duration: 0.68, delay: delay + 0.14, ease: [0.22, 1, 0.36, 1] }}
      >
        {dateline && (
          <strong className="mr-1.5 font-np-mono text-[0.76em] font-semibold uppercase tracking-[0.1em]">
            {dateline}.
          </strong>
        )}
        {text}
      </motion.p>

      {/* CMYK typesetting bar overlay fading out smoothly */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1"
        initial={{ opacity: 1 }}
        animate={inView ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.42, delay: delay + 0.36, ease: 'easeOut' }}
      >
        {bars.map((segments, rowIdx) => (
          <motion.div
            key={rowIdx}
            className="flex h-[9px] w-full items-center gap-[3px]"
            initial={{ scaleX: 0.25, opacity: 0.85 }}
            animate={inView ? { scaleX: 1, opacity: 0 } : { scaleX: 0.25, opacity: 0.85 }}
            style={{ transformOrigin: 'left center' }}
            transition={{ duration: 0.5, delay: delay + rowIdx * 0.055, ease: [0.22, 1, 0.36, 1] }}
          >
            {segments.map((seg, idx) => (
              <span
                key={idx}
                className="block h-full"
                style={{ width: `${seg.widthPct}%`, backgroundColor: seg.color }}
              />
            ))}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

/* ── 5. Halftone Newsprint Image Box + Magnifying Loupe ─────────────────── */
interface HalftoneBoxProps {
  src: string;
  alt: string;
  aspectClass?: string;
  motif?: 'heroSun' | 'pencil' | 'leading' | 'scissors' | 'none';
  forceColor?: boolean;
  showSwatches?: boolean;
  caption?: string;
  className?: string;
}

export function HalftoneBox({
  src,
  alt,
  aspectClass = 'aspect-[16/10]',
  motif = 'none',
  forceColor = false,
  showSwatches = true,
  caption,
  className = ''
}: HalftoneBoxProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { motionEnabled } = useNewspaper();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = hostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    el.style.setProperty('--lx', `${(x / rect.width) * 100}%`);
    el.style.setProperty('--ly', `${(y / rect.height) * 100}%`);
    el.style.setProperty('--lx-px', `${x}px`);
    el.style.setProperty('--ly-px', `${y}px`);
    el.style.setProperty('--lw', `${rect.width}px`);
    el.style.setProperty('--lh', `${rect.height}px`);
  };

  return (
    <div className={`min-w-0 w-full max-w-full ${className}`}>
      <div
        ref={hostRef}
        onPointerMove={handlePointerMove}
        className={`np-loupe-host np-halftone-screen relative overflow-hidden border ${aspectClass}`}
        style={{ borderColor: 'var(--np-rule)' }}
      >
        {/* Base photo with editorial halftone look (zero canvas pixel reads -> zero CORS errors) */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`h-full w-full object-cover transition duration-500 ${
            forceColor ? 'grayscale-0 contrast-[1.03]' : 'np-halftone-photo'
          }`}
        />

        {/* Halftone dot screen overlay */}
        {!forceColor && (
          <div aria-hidden="true" className="np-halftone-dots-overlay pointer-events-none absolute inset-0" />
        )}

        {/* Motif Overlays echoing reference video boxes */}
        {motif === 'heroSun' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 top-1/2 h-[82%] w-[56%] -translate-y-1/2 rounded-full opacity-85"
            style={{
              backgroundImage: 'radial-gradient(#EAE06A 2.1px, transparent 2.4px)',
              backgroundSize: '6px 6px',
              mixBlendMode: 'screen',
              filter: 'drop-shadow(0 0 24px rgba(234,224,106,0.22))'
            }}
          />
        )}

        {motif === 'pencil' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 320 120"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-90"
            preserveAspectRatio="none"
          >
            <path
              d="M12 96 Q36 88 60 96 T108 96 T156 96 T204 96 T252 96"
              fill="none"
              stroke="#66C3E5"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <polygon points="248,92 312,38 320,48 258,100" fill="#66C3E5" opacity="0.88" />
            <polygon points="236,102 248,92 258,100" fill="#E8E3D5" />
          </svg>
        )}

        {motif === 'leading' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-3 flex flex-col gap-2 opacity-75">
            <span className="block h-1.5 w-full bg-[#EAE06A]" />
            <span className="block h-1.5 w-3/4 bg-[#EAE06A]/70" />
          </div>
        )}

        {motif === 'scissors' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 border border-dashed border-[#E8E3D5]/55"
          />
        )}

        {/* Magnifying Loupe showing sharp full-color press photo */}
        {motionEnabled && (
          <div aria-hidden="true" className="np-loupe-lens hidden md:block">
            <div
              className="np-loupe-inner"
              style={{ backgroundImage: `url("${src}")` }}
            />
            <div className="np-loupe-crosshair" />
          </div>
        )}

        {/* Bottom subtle corner badge */}
        <span
          className="pointer-events-none absolute bottom-2 left-2 px-1.5 py-0.5 font-np-mono text-[9px] uppercase tracking-[0.14em]"
          style={{ backgroundColor: 'rgba(14,15,17,0.72)', color: '#E8E3D5' }}
        >
          {forceColor ? 'Color Plate' : (
            <>
              Halftone<span className="hidden sm:inline"> · Hover</span>
            </>
          )}
        </span>
      </div>

      {/* Caption + CMYK Swatch Bar */}
      {(caption || showSwatches) && (
        <div className="mt-2 flex min-w-0 items-center justify-between gap-3">
          {caption ? (
            <p className="min-w-0 flex-1 truncate font-np-serif text-[12px] italic" style={{ color: 'var(--np-ink-muted)' }}>
              {caption}
            </p>
          ) : (
            <span />
          )}
          {showSwatches && (
            <div aria-hidden="true" className="flex shrink-0 items-center gap-[2px]">
              <span className="h-[6px] w-4 bg-[#66C3E5]" />
              <span className="h-[6px] w-4 bg-[#E88CAB]" />
              <span className="h-[6px] w-4 bg-[#EAE06A]" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── 6. Physically-Folded 3D Broadsheet (Unified Upper + Lower Hinge) ───── */
interface FoldedBroadsheetProps {
  upper: ReactNode;
  lower: ReactNode;
  onFoldStateChange?: (isBelowFold: boolean) => void;
}

/**
 * Wraps both "Above the Fold" (upper) and "Below the Fold" (lower) halves inside
 * a single perspective/preserve-3d pressroom stage driven by scroll.
 * A non-transformed ResizeObserver-synced seam tracker prevents 3D feedback jitter.
 */
export function FoldedBroadsheet({
  upper,
  lower,
  onFoldStateChange
}: FoldedBroadsheetProps) {
  const { motionEnabled } = useNewspaper();
  const outerRef = useRef<HTMLDivElement>(null);
  const upperMeasureRef = useRef<HTMLDivElement>(null);
  const seamTrackerRef = useRef<HTMLDivElement>(null);
  const [seamTop, setSeamTop] = useState(900);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Track the exact untransformed vertical offset of the horizontal fold seam
  useEffect(() => {
    const upperEl = upperMeasureRef.current;
    if (!upperEl) return;
    const syncSeam = () => {
      const h = upperEl.offsetHeight;
      if (h > 100) setSeamTop(h);
    };
    syncSeam();
    const ro = new ResizeObserver(syncSeam);
    ro.observe(upperEl);
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: seamTrackerRef,
    offset: ['start 0.96', 'start 0.12']
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 165,
    damping: 28,
    mass: 0.35
  });

  // Whole-sheet cinematic pull-back & right-edge press angle (matches uploaded screenshots)
  const stageScale = useTransform(
    smooth,
    [0, 0.24, 0.48, 0.82, 1],
    isDesktop ? [1, 0.88, 0.84, 0.94, 1] : [1, 0.92, 0.9, 0.96, 1]
  );
  const stageRotateY = useTransform(
    smooth,
    [0, 0.24, 0.48, 0.82, 1],
    isDesktop ? [0, -9, -11.5, -4, 0] : [0, -4, -5, -1.5, 0]
  );
  const stageX = useTransform(
    smooth,
    [0, 0.48, 1],
    isDesktop ? [0, 16, 0] : [0, 0, 0]
  );

  // Upper half tilts backward around bottom crease (positive rotateX tilts top edge into -Z)
  const upperRotateX = useTransform(
    smooth,
    [0, 0.22, 0.48, 0.80, 1],
    isDesktop ? [0, 13, 16, 5, 0] : [0, 7, 9, 3, 0]
  );
  const upperShadeOpacity = useTransform(smooth, [0, 0.45, 0.9, 1], [0, 0.3, 0.08, 0]);

  // Crease specular highlight ridge
  const creaseHighlightOpacity = useTransform(
    smooth,
    [0, 0.2, 0.55, 0.9, 1],
    [0.12, 0.78, 0.84, 0.16, 0]
  );

  // Lower half unfolds from sharply folded backward (negative rotateX folds bottom edge into -Z)
  const lowerRotateX = useTransform(
    smooth,
    [0, 0.16, 0.42, 0.70, 0.92, 1],
    isDesktop ? [-62, -52, -32, -13, -2, 0] : [-34, -26, -15, -5, 0, 0]
  );
  const lowerShadowOpacity = useTransform(
    smooth,
    [0, 0.22, 0.55, 0.85, 1],
    [0.74, 0.62, 0.34, 0.1, 0]
  );

  // Dark ambient pressroom room + peeking right-edge silver guide rails
  const ambientOpacity = useTransform(
    smooth,
    [0, 0.22, 0.48, 0.8, 1],
    [0, 0.82, 0.95, 0.45, 0]
  );

  useEffect(() => {
    if (!onFoldStateChange) return;
    return scrollYProgress.on('change', (v) => {
      onFoldStateChange(v > 0.45);
    });
  }, [onFoldStateChange, scrollYProgress]);

  if (!motionEnabled) {
    return (
      <div ref={outerRef} className="relative">
        <div
          ref={seamTrackerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-4"
          style={{ top: `${seamTop}px` }}
        />
        <div ref={upperMeasureRef}>{upper}</div>
        <div>{lower}</div>
      </div>
    );
  }

  return (
    <div ref={outerRef} className="relative">
      {/* Static untransformed seam tracker positioned at the exact pixel Y of the crease */}
      <div
        ref={seamTrackerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 h-4"
        style={{ top: `${seamTop}px` }}
      />

      {/* Dark pressroom ambient backdrop emerging behind the folding broadsheet */}
      <motion.div
        aria-hidden="true"
        className="np-fold-ambient np-no-print"
        style={{ opacity: ambientOpacity }}
      />

      {/* 3D Perspective Broadsheet Stage */}
      <div
        className="relative z-10"
        style={{ perspective: isDesktop ? '1900px' : '1200px' }}
      >
        <motion.div
          className="relative"
          style={{
            transformStyle: 'preserve-3d',
            scale: stageScale,
            rotateY: stageRotateY,
            x: stageX,
            willChange: 'transform'
          }}
        >
          {/* Upper Half — Above the Fold */}
          <motion.div
            ref={upperMeasureRef}
            className="relative z-10 w-full min-w-0"
            style={{
              transformOrigin: '50% 100%',
              rotateX: upperRotateX,
              transformStyle: 'preserve-3d',
              willChange: 'transform'
            }}
          >
            {upper}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24"
              style={{
                opacity: upperShadeOpacity,
                background:
                  'linear-gradient(0deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.14) 55%, transparent 100%)'
              }}
            />
          </motion.div>

          {/* Specular horizontal fold crease highlight */}
          <motion.div
            aria-hidden="true"
            className="np-crease-highlight pointer-events-none relative z-30 -my-[1px] w-full"
            style={{ opacity: creaseHighlightOpacity }}
          />

          {/* Lower Half — Below the Fold */}
          <motion.div
            className="relative z-10 w-full min-w-0"
            style={{
              transformOrigin: '50% 0%',
              rotateX: lowerRotateX,
              transformStyle: 'preserve-3d',
              willChange: 'transform'
            }}
          >
            {lower}
            {/* Directional fold cast shadow receding away from overhead pressroom lighting */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                opacity: lowerShadowOpacity,
                background:
                  'linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.52) 32%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0.48) 100%)'
              }}
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

/* ── 7. Anatomically-Accurate Forged-Steel Editor's Shears Divider ──────── */
interface ScissorsCutDividerProps {
  rightLabel: string;
}

export function ScissorsCutDivider({ rightLabel }: ScissorsCutDividerProps) {
  const { motionEnabled } = useNewspaper();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.92', 'end 0.18']
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 26,
    mass: 0.3
  });

  // Shears travel smoothly from off-left (-6%) through the entire seam to off-right (106%)
  const scissorLeft = useTransform(smooth, [0, 1], ['-6%', '106%']);
  const slicedWidth = useTransform(smooth, [0, 1], ['0%', '100%']);

  // True rigid-body scissor opening/closing strictly pinned at pivot (124, 75)
  const halfA = useTransform(
    smooth,
    [0, 0.08, 0.17, 0.25, 0.34, 0.42, 0.51, 0.59, 0.68, 0.76, 0.85, 0.93, 1],
    [17.5, 1.5, 16.5, 1.5, 17.5, 1.5, 16.5, 1.5, 17.5, 1.5, 16, 1.5, 6]
  );
  const halfB = useTransform(
    smooth,
    [0, 0.08, 0.17, 0.25, 0.34, 0.42, 0.51, 0.59, 0.68, 0.76, 0.85, 0.93, 1],
    [-17.5, -1.5, -16.5, -1.5, -17.5, -1.5, -16.5, -1.5, -17.5, -1.5, -16, -1.5, -6]
  );
  const rivetRotate = useTransform(smooth, [0, 1], [0, 150]);

  return (
    <div ref={ref} className="relative my-16 select-none overflow-x-clip py-14">
      <div
        className="mb-3 flex items-center justify-between font-np-mono text-[10px] uppercase tracking-[0.22em]"
        style={{ color: 'var(--np-ink-faint)' }}
      >
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-65" />
          Cut
        </span>
        <span className="truncate pl-4">{rightLabel}</span>
      </div>

      {/* Perforated / Physically Sheared Cut Seam */}
      <div className="relative h-[5px] w-full">
        {/* Ahead of blades: crisp dotted perforation */}
        <div
          className="absolute inset-x-0 top-[2px] border-t-[1.5px] border-dashed"
          style={{ borderColor: 'var(--np-rule-strong)' }}
        />

        {/* Behind pivot: crisp dark sheared gap separating the pages */}
        {motionEnabled && (
          <motion.div
            aria-hidden="true"
            className="np-cut-gap absolute inset-y-0 left-0"
            style={{ width: slicedWidth }}
          />
        )}

        {/* Printer registration crosshair marks on seam */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 opacity-45"
          style={{ color: 'var(--np-ink)' }}
        >
          <svg viewBox="0 0 16 16" className="h-full w-full">
            <circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1" />
            <line x1="8" y1="1" x2="8" y2="15" stroke="currentColor" strokeWidth="1" />
            <line x1="1" y1="8" x2="15" y2="8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-55"
          style={{ color: 'var(--np-ink)' }}
        >
          <svg viewBox="0 0 16 16" className="h-full w-full">
            <circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1" />
            <line x1="8" y1="1" x2="8" y2="15" stroke="currentColor" strokeWidth="1" />
            <line x1="1" y1="8" x2="15" y2="8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </span>

        {/* Two Continuous Mirrored Rigid Steel Halves Pinned Strictly at (124, 75) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[50px] z-10 h-[104px] w-52 sm:-top-[62px] sm:h-[128px] sm:w-64"
          style={{
            left: motionEnabled ? scissorLeft : '22%',
            transform: 'translateX(-41.33%)' // exact 124 / 300 pivot alignment
          }}
        >
          <svg viewBox="0 0 300 150" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="np-sc-steel-top" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F4F6F9" />
                <stop offset="35%" stopColor="#CFD5DF" />
                <stop offset="72%" stopColor="#7E8590" />
                <stop offset="100%" stopColor="#41464F" />
              </linearGradient>
              <linearGradient id="np-sc-steel-bot" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6D7480" />
                <stop offset="48%" stopColor="#D1D7E1" />
                <stop offset="100%" stopColor="#353942" />
              </linearGradient>
              <linearGradient id="np-sc-handle-rim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#69707C" />
                <stop offset="46%" stopColor="#14161A" />
                <stop offset="100%" stopColor="#434852" />
              </linearGradient>
              <radialGradient id="np-sc-rivet" cx="35%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="52%" stopColor="#B2B9C4" />
                <stop offset="100%" stopColor="#32363E" />
              </radialGradient>
              <filter id="np-sc-shadow" x="-16%" y="-25%" width="140%" height="165%">
                <feDropShadow dx="2" dy="10" stdDeviation="6.5" floodColor="#000000" floodOpacity="0.65" />
              </filter>
            </defs>

            <g filter="url(#np-sc-shadow)">
              {/* HALF A: Continuous Top Handle -> Pivot (124,75) -> Straight Lower Blade */}
              <motion.g
                style={{
                  transformOrigin: '124px 75px',
                  rotate: motionEnabled ? halfA : 8
                }}
              >
                {/* Straight continuous steel blade & tapered shank passing straight through pivot */}
                <path
                  d="M66 56 L116 69 L126 75 L288 75 L264 81 C224 85 162 86 122 83 C106 81 86 73 62 64 Z"
                  fill="url(#np-sc-steel-bot)"
                  stroke="#17191D"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
                {/* Cutting edge sheen along y=75 */}
                <line x1="126" y1="75.6" x2="286" y2="75.6" stroke="rgba(255,255,255,0.68)" strokeWidth="1.2" />
                {/* Matte-black symmetrical top finger loop */}
                <path
                  d="M14 48 C14 29 30 20 50 26 C66 31 74 44 70 57 C66 67 52 70 36 66 C20 62 14 57 14 48 Z M26 48 C26 55 34 57 44 58 C53 59 59 55 59 48 C59 40 52 35 42 33 C31 31 26 39 26 48 Z"
                  fillRule="evenodd"
                  fill="#0D0E11"
                  stroke="url(#np-sc-handle-rim)"
                  strokeWidth="2.1"
                />
                <path
                  d="M24 37 C34 27 50 27 61 35"
                  fill="none"
                  stroke="rgba(255,255,255,0.34)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </motion.g>

              {/* HALF B: Exact Mirror — Bottom Handle -> Pivot (124,75) -> Straight Upper Blade */}
              <motion.g
                style={{
                  transformOrigin: '124px 75px',
                  rotate: motionEnabled ? halfB : -8
                }}
              >
                {/* Straight continuous steel blade & tapered shank passing straight through pivot */}
                <path
                  d="M66 94 L116 81 L126 75 L288 75 L264 69 C224 65 162 64 122 67 C106 69 86 77 62 86 Z"
                  fill="url(#np-sc-steel-top)"
                  stroke="#17191D"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
                {/* Bright honed bevel highlight along cutting edge y=75 */}
                <line x1="126" y1="74.4" x2="286" y2="74.4" stroke="rgba(255,255,255,0.92)" strokeWidth="1.4" />
                {/* Matte-black symmetrical bottom finger loop */}
                <path
                  d="M14 102 C14 93 20 88 36 84 C52 80 66 83 70 93 C74 106 66 119 50 124 C30 130 14 121 14 102 Z M26 102 C26 111 31 119 42 117 C52 115 59 110 59 102 C59 95 53 91 44 92 C34 93 26 95 26 102 Z"
                  fillRule="evenodd"
                  fill="#0D0E11"
                  stroke="url(#np-sc-handle-rim)"
                  strokeWidth="2.1"
                />
                <path
                  d="M24 113 C34 123 50 123 61 115"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </motion.g>

              {/* Single Clean Recessed Brushed-Steel Pivot Screw strictly at (124, 75) */}
              <circle cx="124" cy="75" r="7.2" fill="#181A1E" stroke="#4D535E" strokeWidth="1" />
              <circle cx="124" cy="75" r="4.9" fill="url(#np-sc-rivet)" stroke="#23262C" strokeWidth="0.8" />
              <motion.g
                style={{
                  transformOrigin: '124px 75px',
                  rotate: motionEnabled ? rivetRotate : 20
                }}
              >
                <line x1="120.2" y1="75" x2="127.8" y2="75" stroke="#2D3138" strokeWidth="1.2" strokeLinecap="round" />
              </motion.g>
              <circle cx="122.6" cy="73.4" r="1.1" fill="rgba(255,255,255,0.75)" />
            </g>
          </svg>
        </motion.div>
      </div>
    </div>
  );
}
