import { useCallback, useEffect, useRef, useState } from 'react';
import { Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  fetchTestimonialsFromSupabase,
  getTestimonials,
  type TestimonialItem
} from '../../lib/siteContentData';
import { Blob } from '../ui/Decor';

const smoothRange = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function Testimonials() {
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(() => getTestimonials());
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const quoteRefs = useRef<(HTMLDivElement | null)[]>([]);
  const avatarImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const authorRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let active = true;
    const sync = () => setTestimonials(getTestimonials());
    sync();
    void fetchTestimonialsFromSupabase().then((rows) => {
      if (active && rows) setTestimonials(rows);
    });
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_testimonials_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_testimonials_updated', sync);
    };
  }, []);

  const scrollToIndex = useCallback(
    (targetIndex: number) => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;
      const count = testimonials.length;
      const clamped = Math.max(0, Math.min(count - 1, targetIndex));
      const vh = window.innerHeight || 1;
      const maxScroll = Math.max(0, sectionEl.offsetHeight - vh);
      const sectionTopDoc = window.scrollY + sectionEl.getBoundingClientRect().top;
      const ratio = count > 1 ? clamped / (count - 1) : 0;
      window.scrollTo({
        top: Math.max(0, sectionTopDoc + ratio * maxScroll),
        behavior: 'smooth',
      });
    },
    [testimonials.length]
  );

  const paginate = useCallback(
    (direction: number) => {
      const count = testimonials.length;
      if (!count) return;
      scrollToIndex((activeIndexRef.current + direction + count) % count);
    },
    [scrollToIndex, testimonials.length]
  );

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const count = testimonials.length;
    if (!count) return;
    let sectionHeight = sectionEl.offsetHeight || 1;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const measure = () => {
      sectionHeight = sectionEl.offsetHeight || 1;
    };

    const applyState = (p: number) => {
      for (let i = 0; i < count; i++) {
        const diff = i - p;
        const absDiff = Math.abs(diff);

        // Non-overlapping fade window so outgoing & incoming text never double up
        const textOpacity = 1 - smoothRange(0.1, 0.44, absDiff);

        // Quote text glides cleanly along the vertical center axis
        const quoteEl = quoteRefs.current[i];
        if (quoteEl) {
          const quoteShiftY = reducedMotion ? 0 : diff * 28;

          quoteEl.style.opacity = textOpacity.toFixed(4);
          quoteEl.style.transform = `translate3d(0, ${quoteShiftY.toFixed(2)}px, 0)`;
          quoteEl.style.pointerEvents = absDiff < 0.45 ? 'auto' : 'none';
          quoteEl.style.visibility = textOpacity <= 0.005 ? 'hidden' : 'visible';
        }

        // Profile photo crossfades in place inside the stationary circular frame
        const imgEl = avatarImgRefs.current[i];
        if (imgEl) {
          const imgOpacity = 1 - smoothRange(0.14, 0.62, absDiff);
          const imgScale = reducedMotion ? 1 : 1.04 - (1 - Math.min(1, absDiff)) * 0.04;

          imgEl.style.opacity = imgOpacity.toFixed(4);
          imgEl.style.transform = `scale(${imgScale.toFixed(4)})`;
        }

        // Name & role glide cleanly along the vertical center axis
        const authorEl = authorRefs.current[i];
        if (authorEl) {
          const authorShiftY = reducedMotion ? 0 : diff * 18;

          authorEl.style.opacity = textOpacity.toFixed(4);
          authorEl.style.transform = `translate3d(0, ${authorShiftY.toFixed(2)}px, 0)`;
          authorEl.style.pointerEvents = absDiff < 0.45 ? 'auto' : 'none';
          authorEl.style.visibility = textOpacity <= 0.005 ? 'hidden' : 'visible';
        }
      }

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
      const rectTop = sectionEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const maxScroll = Math.max(1, sectionHeight - vh);
      const rawProgress = Math.max(0, Math.min(1, -rectTop / maxScroll));
      const rawP = rawProgress * Math.max(0, count - 1);

      const dtLerp = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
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
    resizeObserver.observe(sectionEl);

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
  }, [testimonials.length]);

  return (
    <section
      id="voices"
      ref={sectionRef}
      aria-label="Voices of Rotaract"
      className="relative z-20 h-[260vh] w-full bg-[#ECECE8] text-ink"
    >
      <div className="sticky top-0 flex h-[100dvh] w-full items-center justify-center overflow-hidden py-16">
        <Blob className="-left-10 top-10 h-72 w-72 bg-gold/10" />
        <Blob className="-right-10 bottom-10 h-72 w-72 bg-ink/5" />

        <div className="relative z-10 mx-auto w-full max-w-3xl px-6 text-center">
          <div>
            <Quote className="mx-auto mb-6 h-12 w-12 text-gold" />
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-ink/65">
              Voices of Rotaract
            </p>
          </div>

          {/* Sliding Quote Slot */}
          <div className="relative mx-auto mt-7 h-[190px] max-w-2xl overflow-hidden sm:h-[155px] md:h-[145px]">
            {testimonials.map((testimonial, index) => (
              <div
                key={testimonial.name}
                ref={(el) => {
                  quoteRefs.current[index] = el;
                }}
                style={{
                  opacity: index === 0 ? 1 : 0,
                  transform:
                    index === 0 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 28px, 0)',
                  pointerEvents: index === 0 ? 'auto' : 'none',
                  visibility: index === 0 ? 'visible' : 'hidden',
                }}
                className="absolute inset-0 flex items-center justify-center will-change-[transform,opacity]"
              >
                <p className="font-cormorant text-lg font-medium leading-[1.48] tracking-[0.01em] text-ink [text-wrap:balance] sm:text-2xl sm:leading-[1.52] md:text-[1.6rem]">
                  “{testimonial.quote}”
                </p>
              </div>
            ))}
          </div>

          {/* Stationary Circular Profile Frame (photos crossfade inside) */}
          <div className="relative mx-auto mt-6 h-16 w-16 overflow-hidden rounded-full bg-ink/10 ring-4 ring-gold/40">
            {testimonials.map((testimonial, index) => (
              <img
                key={testimonial.name}
                ref={(el) => {
                  avatarImgRefs.current[index] = el;
                }}
                src={testimonial.image}
                alt={testimonial.name}
                loading="eager"
                decoding="async"
                style={{
                  opacity: index === 0 ? 1 : 0,
                  transform: index === 0 ? 'scale(1)' : 'scale(1.04)',
                }}
                className="absolute inset-0 h-full w-full object-cover object-top will-change-[transform,opacity]"
              />
            ))}
          </div>

          {/* Sliding Name & Role Slot */}
          <div className="relative mt-3 h-12 overflow-hidden">
            {testimonials.map((testimonial, index) => (
              <div
                key={testimonial.name}
                ref={(el) => {
                  authorRefs.current[index] = el;
                }}
                style={{
                  opacity: index === 0 ? 1 : 0,
                  transform:
                    index === 0 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 18px, 0)',
                  pointerEvents: index === 0 ? 'auto' : 'none',
                  visibility: index === 0 ? 'visible' : 'hidden',
                }}
                className="absolute inset-0 flex flex-col items-center justify-center will-change-[transform,opacity]"
              >
                <p className="font-display font-bold text-ink">{testimonial.name}</p>
                <p className="font-body text-sm text-ink/65">{testimonial.role}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => paginate(-1)}
              aria-label="Previous testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/10 text-ink transition-colors hover:bg-ink/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex gap-2">
              {testimonials.map((testimonial, testimonialIndex) => (
                <button
                  key={testimonial.name}
                  type="button"
                  onClick={() => scrollToIndex(testimonialIndex)}
                  aria-label={`Go to testimonial ${testimonialIndex + 1}`}
                  aria-current={testimonialIndex === activeIndex ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all ${testimonialIndex === activeIndex ? 'w-8 bg-gold' : 'w-2 bg-ink/25'
                    }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => paginate(1)}
              aria-label="Next testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/10 text-ink transition-colors hover:bg-ink/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
