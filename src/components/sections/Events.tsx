import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { MapPin, CalendarDays } from 'lucide-react';
import { type EventItem } from '../../lib/data';
import { fetchEventsFromSupabase, getEvents } from '../../lib/siteContentData';

/* ─────────────────────────────────────────────────────────────────────────
   Live countdown
───────────────────────────────────────────────────────────────────────── */
function useCountdown(target: string) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, +new Date(target) - Date.now())
  );
  useEffect(() => {
    const id = setInterval(
      () => setRemaining(Math.max(0, +new Date(target) - Date.now())),
      1000
    );
    return () => clearInterval(id);
  }, [target]);
  return {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining % 86400000) / 3600000),
    minutes: Math.floor((remaining % 3600000) / 60000),
    seconds: Math.floor((remaining % 60000) / 1000),
  };
}

/* ── Countdown cell ───────────────────────────────────────────────────── */
function CountdownCell({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center border border-white/10 px-3 py-2 sm:px-4 sm:py-3">
      <span
        className="font-cormorant text-2xl font-light tabular-nums leading-none sm:text-3xl"
        style={{ color: 'rgb(197,160,71)' }}
      >
        {String(value).padStart(2, '0')}
      </span>
      <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-white/40">
        {label}
      </span>
    </div>
  );
}

type NodeSlot = 'mobile' | 'desktop';

interface NodeRefs {
  box: HTMLSpanElement | null;
  core: HTMLSpanElement | null;
  pulse: HTMLSpanElement | null;
}

interface ItemNodeTargets {
  mobile: NodeRefs;
  desktop: NodeRefs;
  mobileCard: HTMLElement | null;
  desktopCard: HTMLElement | null;
}

const createEmptyNodeRefs = (): NodeRefs => ({
  box: null,
  core: null,
  pulse: null,
});

const NODE_BOX_ACTIVE = ['border-gold', 'shadow-[0_0_16px_rgba(197,160,71,0.55)]'];
const NODE_BOX_INACTIVE = ['border-gold/30'];
const NODE_CORE_ACTIVE = ['bg-gold', 'shadow-[0_0_8px_rgba(228,204,127,0.85)]', 'scale-105'];
const NODE_CORE_INACTIVE = ['bg-gold/30'];
const CARD_ACTIVE = ['border-gold/50', 'shadow-[0_16px_50px_rgba(197,160,71,0.16)]'];
const CARD_INACTIVE = ['border-gold/20', 'shadow-[0_12px_40px_rgba(0,0,0,0.65)]'];

function applyNodeVisual(node: NodeRefs, active: boolean) {
  if (node.box) {
    NODE_BOX_ACTIVE.forEach((cls) => node.box!.classList.toggle(cls, active));
    NODE_BOX_INACTIVE.forEach((cls) => node.box!.classList.toggle(cls, !active));
  }
  if (node.core) {
    NODE_CORE_ACTIVE.forEach((cls) => node.core!.classList.toggle(cls, active));
    NODE_CORE_INACTIVE.forEach((cls) => node.core!.classList.toggle(cls, !active));
  }
  if (node.pulse) {
    node.pulse.classList.toggle('opacity-100', active);
    node.pulse.classList.toggle('scale-125', active);
    node.pulse.classList.toggle('opacity-0', !active);
    node.pulse.classList.toggle('animate-ping', active);
  }
}

function applyCardVisual(card: HTMLElement | null, active: boolean) {
  if (!card) return;
  CARD_ACTIVE.forEach((cls) => card.classList.toggle(cls, active));
  CARD_INACTIVE.forEach((cls) => card.classList.toggle(cls, !active));
}

/* ─────────────────────────────────────────────────────────────────────────
   Single timeline item
   isLeft  → card on left,  slides in from left
   !isLeft → card on right, slides in from right
───────────────────────────────────────────────────────────────────────── */
function TimelineItem({
  event,
  index,
  registerRow,
  registerNode,
  registerCard,
}: {
  event: EventItem;
  index: number;
  registerRow: (index: number, el: HTMLDivElement | null) => void;
  registerNode: (
    index: number,
    slot: NodeSlot,
    part: keyof NodeRefs,
    el: HTMLSpanElement | null
  ) => void;
  registerCard: (index: number, slot: NodeSlot, el: HTMLElement | null) => void;
}) {
  const isLeft = index % 2 === 0;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-15% 0px -15% 0px' });

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      (ref as { current: HTMLDivElement | null }).current = el;
      registerRow(index, el);
    },
    [index, registerRow]
  );

  const cardVariants = {
    hidden: { opacity: 0, x: isLeft ? -60 : 60 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const mobileCardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const renderNode = (slot: NodeSlot) => (
    <div className="relative z-20 flex h-9 w-9 shrink-0 items-center justify-center">
      {/* Subtle outer pulse ring (shown when traveler reaches this milestone) */}
      <span
        ref={(el) => registerNode(index, slot, 'pulse', el)}
        aria-hidden="true"
        className="pointer-events-none absolute h-6 w-6 rounded-[4px] border border-gold/70 opacity-0 transition-opacity duration-300 motion-reduce:animate-none"
      />
      {/* Framed geometric node square [■] */}
      <span
        ref={(el) => registerNode(index, slot, 'box', el)}
        className="relative flex h-6 w-6 items-center justify-center rounded-[3px] border border-gold/30 bg-[#0c0c0c] transition-all duration-300"
      >
        <span
          ref={(el) => registerNode(index, slot, 'core', el)}
          className="h-3 w-3 rounded-[1.5px] bg-gold/30 transition-all duration-300"
        />
      </span>
    </div>
  );

  return (
    <div ref={setRef} className="relative">
      {/* ── Mobile layout (<md): Left axis with full-width cards ── */}
      <div className="flex items-start gap-3 sm:gap-6 md:hidden">
        <div className="flex flex-col items-center pt-6">{renderNode('mobile')}</div>
        <motion.div
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          variants={mobileCardVariants}
          className="min-w-0 w-full flex-1"
        >
          <EventCard
            event={event}
            index={index}
            cardRef={(el) => registerCard(index, 'mobile', el)}
          />
        </motion.div>
      </div>

      {/* ── Desktop layout (md+): Centered alternating timeline ── */}
      <div className="hidden md:grid md:grid-cols-[1fr_56px_1fr] md:items-start">
        {/* Left slot */}
        <div className={isLeft ? 'flex justify-end pr-6 sm:pr-10' : ''}>
          {isLeft && (
            <motion.div
              initial="hidden"
              animate={inView ? 'visible' : 'hidden'}
              variants={cardVariants}
              className="w-full max-w-md"
            >
              <EventCard
                event={event}
                index={index}
                cardRef={(el) => registerCard(index, 'desktop', el)}
              />
            </motion.div>
          )}
        </div>

        {/* Centre axis node */}
        <div className="flex flex-col items-center pt-6">{renderNode('desktop')}</div>

        {/* Right slot */}
        <div className={!isLeft ? 'flex justify-start pl-6 sm:pl-10' : ''}>
          {!isLeft && (
            <motion.div
              initial="hidden"
              animate={inView ? 'visible' : 'hidden'}
              variants={cardVariants}
              className="w-full max-w-md"
            >
              <EventCard
                event={event}
                index={index}
                cardRef={(el) => registerCard(index, 'desktop', el)}
              />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Event card interior (shared by both sides) ───────────────────────── */
function EventCard({
  event,
  index,
  cardRef,
}: {
  event: EventItem;
  index: number;
  cardRef?: (el: HTMLElement | null) => void;
}) {
  const { days, hours, minutes, seconds } = useCountdown(event.targetDate);
  return (
    <article
      ref={cardRef}
      className="group overflow-hidden rounded-2xl border border-gold/20 bg-black/70 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-500 hover:border-gold/45 hover:shadow-[0_16px_50px_rgba(197,160,71,0.18)]"
    >
      {/* Poster Image (unobstructed full artwork) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/40">
        <img
          src={event.image}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-30" />
      </div>

      {/* Details & Live Countdown below poster */}
      <div className="p-5 sm:p-6">
        {/* Header row: Event index & Avenue pill */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-gold/80">
            Event {String(index + 1).padStart(2, '0')}
          </span>
          {event.avenue && (
            <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-gold sm:text-[11px]">
              {event.avenue}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-cormorant text-2xl font-light uppercase leading-[1.1] tracking-[0.05em] text-white sm:text-3xl">
          {event.title}
        </h3>

        {/* Subtitle */}
        {event.subtitle && (
          <p className="mt-1 font-body text-xs font-light tracking-wide text-white/70">
            {event.subtitle}
          </p>
        )}

        {/* Date & Location */}
        <div className="my-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-white/10 py-3">
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white/85">
            <CalendarDays className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'rgb(197,160,71)' }} />
            {event.date}
          </span>
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white/60">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'rgb(197,160,71)' }} />
            {event.location}
          </span>
        </div>

        {/* Live Countdown */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          <CountdownCell value={days} label="Days" />
          <CountdownCell value={hours} label="Hrs" />
          <CountdownCell value={minutes} label="Min" />
          <CountdownCell value={seconds} label="Sec" />
        </div>
      </div>
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section
───────────────────────────────────────────────────────────────────────── */
export function Events() {
  const [events, setEvents] = useState<EventItem[]>(() => getEvents());

  const timelineRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const travelerRef = useRef<HTMLDivElement>(null);
  const wheelSpinRef = useRef<HTMLDivElement>(null);
  const rowElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const nodeTargetsRef = useRef<ItemNodeTargets[]>([]);

  const ensureItemTarget = (index: number): ItemNodeTargets => {
    if (!nodeTargetsRef.current[index]) {
      nodeTargetsRef.current[index] = {
        mobile: createEmptyNodeRefs(),
        desktop: createEmptyNodeRefs(),
        mobileCard: null,
        desktopCard: null,
      };
    }
    return nodeTargetsRef.current[index];
  };

  const registerRow = useCallback((index: number, el: HTMLDivElement | null) => {
    rowElsRef.current[index] = el;
  }, []);

  const registerNode = useCallback(
    (index: number, slot: NodeSlot, part: keyof NodeRefs, el: HTMLSpanElement | null) => {
      ensureItemTarget(index)[slot][part] = el;
    },
    []
  );

  const registerCard = useCallback((index: number, slot: NodeSlot, el: HTMLElement | null) => {
    const target = ensureItemTarget(index);
    if (slot === 'mobile') {
      target.mobileCard = el;
    } else {
      target.desktopCard = el;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const sync = () => setEvents(getEvents());
    void fetchEventsFromSupabase().then((rows) => {
      if (active && rows) setEvents(rows);
    });
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_events_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_events_updated', sync);
    };
  }, []);

  useEffect(() => {
    const timelineEl = timelineRef.current;
    if (!timelineEl) return;

    const count = events.length;
    const nodeYs = new Float32Array(count);
    const nodeActiveState = new Uint8Array(count);
    let trackHeight = 1;
    let currentProgress = 0;
    let lastAppliedProgress = -1;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const measure = () => {
      trackHeight = timelineEl.offsetHeight || 1;
      for (let i = 0; i < count; i++) {
        const rowEl = rowElsRef.current[i];
        nodeYs[i] = rowEl ? rowEl.offsetTop + 42 : 0;
      }
    };

    const setNodeActive = (index: number, active: boolean) => {
      const target = nodeTargetsRef.current[index];
      if (!target) return;
      applyNodeVisual(target.mobile, active);
      applyNodeVisual(target.desktop, active);
      applyCardVisual(target.mobileCard, active);
      applyCardVisual(target.desktopCard, active);
    };

    const applyProgress = (progress: number) => {
      const clamped = progress < 0 ? 0 : progress > 1 ? 1 : progress;
      const tipY = clamped * trackHeight;

      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleY(${clamped.toFixed(5)})`;
      }
      if (travelerRef.current) {
        travelerRef.current.style.transform = `translate3d(-50%, ${(tipY - 22).toFixed(2)}px, 0)`;
      }
      if (wheelSpinRef.current) {
        const angleDeg = reducedMotion ? 0 : tipY * 1.25;
        wheelSpinRef.current.style.transform = `rotate(${angleDeg.toFixed(2)}deg)`;
      }

      for (let i = 0; i < count; i++) {
        const isActive = tipY >= nodeYs[i] - 8 ? 1 : 0;
        if (nodeActiveState[i] !== isActive) {
          nodeActiveState[i] = isActive;
          setNodeActive(i, isActive === 1);
        }
      }
    };

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Single DOM geometry read per frame
      const rectTop = timelineEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const rawProgress = Math.max(0, Math.min(1, (vh * 0.56 - rectTop) / trackHeight));

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
      let nextProgress = currentProgress + (rawProgress - currentProgress) * dtLerp;
      let needsMoreFrames = false;

      if (Math.abs(rawProgress - nextProgress) <= 0.0005) {
        nextProgress = rawProgress;
      } else {
        needsMoreFrames = true;
      }

      currentProgress = nextProgress;

      if (Math.abs(nextProgress - lastAppliedProgress) > 0.0002) {
        lastAppliedProgress = nextProgress;
        applyProgress(nextProgress);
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
      measure();
      lastAppliedProgress = -1;
      startLoop();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startLoop();
    };

    // Initialize node visuals & geometry
    measure();
    for (let i = 0; i < count; i++) {
      nodeActiveState[i] = 0;
      setNodeActive(i, false);
    }
    tick(performance.now());

    const resizeObserver = new ResizeObserver(() => {
      measure();
      lastAppliedProgress = -1;
      startLoop();
    });
    resizeObserver.observe(timelineEl);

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
  }, [events.length]);

  return (
    <section
      id="events"
      className="relative w-full overflow-hidden scroll-mt-24"
      style={{ backgroundColor: '#0c0c0c' }}
    >
      <div className="pointer-events-none absolute -right-40 top-24 h-[32rem] w-[32rem] rounded-full bg-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-52 bottom-0 h-[28rem] w-[28rem] rounded-full bg-gold/5 blur-3xl" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:px-8 md:py-36">
        {/* ── Section header ── */}
        <div className="mb-14 text-center sm:mb-20">
          <span className="font-mono text-xs uppercase tracking-[0.28em] text-[rgb(197,160,71)]">
            ◆ &nbsp;What's Next
          </span>
          <h2 className="mt-4 font-cormorant text-4xl font-light uppercase leading-[1.06] tracking-[0.07em] text-white sm:text-5xl md:text-6xl">
            Upcoming <span style={{ color: 'rgb(197,160,71)' }}>Events</span>
          </h2>
        </div>

        {/* ── Timeline ── */}
        <div ref={timelineRef} className="relative">
          {/* Axis track (background dashed spine) */}
          <div
            aria-hidden="true"
            className="absolute left-[18px] top-0 h-full w-[2px] -translate-x-1/2 md:left-1/2"
            style={{
              backgroundColor: 'rgba(255,255,255,0.06)',
              backgroundImage:
                'repeating-linear-gradient(to bottom, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 6px, transparent 6px, transparent 14px)',
            }}
          />

          {/* Active gold progress fill */}
          <div
            ref={progressLineRef}
            aria-hidden="true"
            className="absolute left-[18px] top-0 h-full w-[2px] -translate-x-1/2 origin-top will-change-transform md:left-1/2"
            style={{
              transform: 'scaleY(0)',
              background:
                'linear-gradient(to bottom, rgba(197,160,71,0.55) 0%, rgb(197,160,71) 65%, rgb(228,204,127) 100%)',
              boxShadow: '0 0 12px rgba(197,160,71,0.6)',
            }}
          />

          {/* Scroll-driven rotating Rotary wheel */}
          <div
            ref={travelerRef}
            aria-hidden="true"
            style={{ transform: 'translate3d(-50%, -22px, 0)' }}
            className="pointer-events-none absolute left-[18px] top-0 z-30 flex h-11 w-11 items-center justify-center will-change-transform md:left-1/2"
          >
            {/* Ambient glow halo */}
            <span className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/25 blur-md" />
            {/* Dark circular mask behind wheel so spine doesn't cut through spokes */}
            <span className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0c0c0c]/90" />
            {/* Spinning wheel container */}
            <div
              ref={wheelSpinRef}
              className="relative h-10 w-10 will-change-transform sm:h-11 sm:w-11"
            >
              <img
                src="/assets/rotary-wheel.png"
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_0_10px_rgba(228,204,127,0.65)]"
              />
            </div>
          </div>

          {/* Items */}
          <div className="flex flex-col gap-12 sm:gap-16 md:gap-20">
            {events.map((event, i) => (
              <TimelineItem
                key={event.id}
                event={event}
                index={i}
                registerRow={registerRow}
                registerNode={registerNode}
                registerCard={registerCard}
              />
            ))}
          </div>

          {/* Bottom cap dot */}
          <div
            className="absolute bottom-0 left-[18px] h-2 w-2 -translate-x-1/2 rounded-full md:left-1/2"
            style={{ backgroundColor: 'rgb(197,160,71)', opacity: 0.45 }}
          />
        </div>
      </div>
    </section>
  );
}
