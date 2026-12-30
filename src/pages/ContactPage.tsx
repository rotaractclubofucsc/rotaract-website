import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowUpRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Share2,
  Youtube
} from 'lucide-react';

import {
  fetchSiteSettingsFromSupabase,
  getSiteSettings,
  type SiteSettings
} from '../lib/siteContentData';

const CONTACT_HERO_IMAGE = '/assets/heroes/contact_hero.webp';

const SOCIAL_ICON_MAP = {
  instagram: Instagram,
  facebook: Facebook,
  linkedin: Linkedin,
  youtube: Youtube
} as const;

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function LetsTalkZoomSection({ clubEmail }: { clubEmail: string }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLParagraphElement | null>(null);
  const textRef = useRef<HTMLHeadingElement | null>(null);
  const lineRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl) return;

    let scrollable = 1;
    let stageH = 720;
    let target = 0;
    let current = 0;
    let rafId = 0;

    const readTarget = () => {
      const rect = sectionEl.getBoundingClientRect();
      target = clamp(-rect.top / scrollable, 0, 1);
    };

    const renderFrame = (p: number) => {
      const e = 1 - Math.pow(1 - p, 3);

      if (auraRef.current) {
        const auraScale = 0.55 + 0.65 * e;
        const auraOpacity = 0.06 + 0.78 * e;
        auraRef.current.style.transform = `scale(${auraScale.toFixed(4)})`;
        auraRef.current.style.opacity = auraOpacity.toFixed(3);
      }

      if (textRef.current) {
        const y = (1 - e) * -Math.min(stageH * 0.28, 220);
        const scale = 1 + (1 - e) * 1.75;
        const opacity = clamp(0.08 + Math.pow(p, 0.75) * 0.92, 0.08, 1);
        textRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        textRef.current.style.opacity = opacity.toFixed(3);
      }

      if (eyebrowRef.current) {
        const et = clamp((p - 0.32) / 0.46, 0, 1);
        const ee = 1 - Math.pow(1 - et, 3);
        eyebrowRef.current.style.opacity = ee.toFixed(3);
        eyebrowRef.current.style.transform = `translate3d(0, ${((1 - ee) * -14).toFixed(2)}px, 0)`;
      }

      if (lineRef.current) {
        const lt = clamp((p - 0.44) / 0.44, 0, 1);
        const le = 1 - Math.pow(1 - lt, 3);
        lineRef.current.style.transform = `scaleX(${le.toFixed(4)})`;
        lineRef.current.style.opacity = le.toFixed(3);
      }

      if (ctaRef.current) {
        const ct = clamp((p - 0.56) / 0.38, 0, 1);
        const ce = 1 - Math.pow(1 - ct, 3);
        ctaRef.current.style.opacity = ce.toFixed(3);
        ctaRef.current.style.transform = `translate3d(0, ${((1 - ce) * 14).toFixed(2)}px, 0)`;
        ctaRef.current.style.pointerEvents = ce > 0.2 ? 'auto' : 'none';
      }
    };

    const tick = () => {
      rafId = 0;
      const diff = target - current;
      if (Math.abs(diff) < 0.0002) {
        current = target;
        renderFrame(current);
        return;
      }
      current += diff * 0.1;
      renderFrame(current);
      rafId = requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const measure = () => {
      stageH = stageEl.clientHeight || window.innerHeight || 720;
      scrollable = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
      readTarget();
      current = target;
      renderFrame(current);
    };

    const onScroll = () => {
      const rect = sectionEl.getBoundingClientRect();
      const nextTarget = clamp(-rect.top / scrollable, 0, 1);
      if (
        (rect.bottom < -350 || rect.top > window.innerHeight + 350) &&
        Math.abs(nextTarget - current) < 0.0005
      ) {
        target = nextTarget;
        return;
      }
      target = nextTarget;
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
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <section className="relative z-20 flex min-h-[75vh] w-full flex-col items-center justify-center bg-[#ebe5d8] px-6 py-24 text-center text-[#14110E]">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.34em] text-[#8C6D23]">
          ◆ &nbsp;Rotaract Club of UCSC
        </p>
        <h2 className="mt-5 font-cormorant text-6xl font-light uppercase leading-[0.94] tracking-[0.08em] sm:text-8xl md:text-[7.5rem]">
          <span className="text-[#14110E]">Let’s </span>
          <span className="font-normal text-[#A88228]">Talk</span>
        </h2>
        <div
          aria-hidden="true"
          className="mt-8 h-px w-40 bg-gradient-to-r from-transparent via-[#A88228] to-transparent"
        />
        <a
          href={`mailto:${clubEmail}`}
          className="group mt-8 inline-flex items-center gap-2 rounded-full border border-[#14110E]/20 bg-[#14110E] px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] text-[#FBF8F3] transition-all duration-300 hover:border-[#A88228] hover:bg-[#A88228] hover:text-black"
        >
          <span>{clubEmail}</span>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative z-20 h-[195vh] overflow-x-clip bg-[#ebe5d8] text-[#14110E]"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-[100dvh] min-h-[560px] w-full flex-col items-center justify-center overflow-hidden px-6 text-center"
      >
        {/* Ambient radial gold spotlight */}
        <div
          ref={auraRef}
          aria-hidden="true"
          style={{ willChange: 'transform, opacity' }}
          className="pointer-events-none absolute h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(197,160,71,0.22)_0%,rgba(235,229,216,0)_70%)] sm:h-[680px] sm:w-[680px]"
        />

        <p
          ref={eyebrowRef}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="relative z-10 mb-5 font-mono text-[11px] font-bold uppercase tracking-[0.34em] text-[#8C6D23]"
        >
          ◆ &nbsp;Rotaract Club of UCSC
        </p>

        <h2
          ref={textRef}
          style={{ willChange: 'transform, opacity', transformOrigin: 'center center' }}
          className="relative z-10 select-none font-cormorant text-6xl font-light uppercase leading-[0.94] tracking-[0.08em] sm:text-8xl md:text-[7.5rem] lg:text-[9.5rem] xl:text-[11rem]"
        >
          <span className="text-[#14110E]">Let’s </span>
          <span className="font-normal text-[#A88228] drop-shadow-[0_10px_28px_rgba(168,130,40,0.18)]">
            Talk
          </span>
        </h2>

        <div
          ref={lineRef}
          aria-hidden="true"
          style={{ transform: 'scaleX(0)', opacity: 0, transformOrigin: 'center center' }}
          className="relative z-10 mt-8 h-px w-44 bg-gradient-to-r from-transparent via-[#A88228] to-transparent sm:w-64"
        />

        <div
          ref={ctaRef}
          style={{ opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          className="relative z-10 mt-8"
        >
          <a
            href={`mailto:${clubEmail}`}
            className="group inline-flex items-center gap-2 rounded-full border border-[#14110E]/20 bg-[#14110E] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FBF8F3] transition-all duration-300 hover:border-[#A88228] hover:bg-[#A88228] hover:text-black sm:text-xs"
          >
            <span>{clubEmail}</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function ContactPage() {
  const [settings, setSettings] = useState<SiteSettings>(() => getSiteSettings());
  const backdropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const sync = () => setSettings(getSiteSettings());
    sync();
    void fetchSiteSettingsFromSupabase().then((next) => {
      if (active && next) setSettings(next);
    });
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_site_settings_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_site_settings_updated', sync);
    };
  }, []);
  const { scrollY } = useScroll();
  const blurAmount = useTransform(scrollY, [0, 550], [0, 10]);
  const brightnessAmount = useTransform(scrollY, [0, 550], [92, 34]);
  const imageFilter = useTransform(
    [blurAmount, brightnessAmount],
    (values: (string | number)[]) =>
      `blur(${values[0]}px) brightness(${values[1]}%) contrast(105%)`
  );
  const overlayOpacity = useTransform(scrollY, [0, 550], [0.22, 0.86]);

  useEffect(() => {
    const el = backdropRef.current;
    if (!el) return;
    let hidden = false;
    const sync = () => {
      const shouldHide = window.scrollY > window.innerHeight * 2.3;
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

  return (
    <main className="relative w-full bg-[#060606] text-white selection:bg-[#C5A047] selection:text-black">
      {/* ── FIXED FULLSCREEN HERO BACKDROP ── */}
      <div ref={backdropRef} className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div className="h-full w-full" style={{ filter: imageFilter }}>
          <img
            src={CONTACT_HERO_IMAGE}
            alt="Rotaractors welcoming visitors on campus"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        </motion.div>
        <motion.div
          className="absolute inset-0 bg-black pointer-events-none"
          style={{ opacity: overlayOpacity }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-80 sm:h-[420px] bg-gradient-to-t from-black/95 via-black/60 to-transparent"
        />
      </div>

      {/* ── SECTION 1: FULLSCREEN HERO TITLE ── */}
      <section className="relative z-20 flex min-h-screen w-full flex-col justify-end px-6 pb-8 sm:px-12 sm:pb-12 md:pb-16">
        <div className="max-w-4xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
          >
            <h1 className="select-none font-cormorant text-4xl font-light uppercase leading-[1.08] tracking-[0.09em] text-white sm:text-5xl md:text-6xl lg:text-[4.75rem]">
              Let’s
              <br />
              <span className="font-normal text-[#C5A047]">Connect</span>
            </h1>
          </motion.div>
        </div>
      </section>

      {/* ── SECTION 2: DARK AREA — START A CONVERSATION + LOCATION, EMAIL, SOCIALS ── */}
      <section className="relative z-20 flex min-h-screen w-full items-center border-b border-[#C5A047]/25 px-6 py-28 sm:px-12 lg:py-36">

        <div className="relative mx-auto w-full max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <h2 className="font-cormorant text-4xl font-light uppercase leading-[1.08] tracking-[0.09em] text-white sm:text-5xl md:text-6xl lg:text-[4.5rem]">
              Start a
              <br />
              <span className="font-normal text-[#C5A047]">Conversation</span>
            </h2>
            <p className="mt-4 font-cormorant text-sm uppercase tracking-[0.24em] text-white/60 sm:text-base">
              Rotaract Club of UCSC · Contact &amp; Partnerships
            </p>
          </motion.div>

          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.9, delay: 0.12, ease: EASE }}
            className="my-12 h-px w-full origin-left bg-gradient-to-r from-[#C5A047]/65 via-white/15 to-transparent"
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* 01 · Location */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
              className="group flex flex-col justify-between rounded-3xl border border-white/12 bg-black/50 p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-[#C5A047]/55 hover:bg-black/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#C5A047]/35 bg-[#C5A047]/10 text-[#C5A047]">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                    01 · Location
                  </span>
                </div>
                <h3 className="mt-7 font-cormorant text-2xl font-light uppercase tracking-[0.05em] text-white">
                  University of Colombo School of Computing
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  {settings.clubAddress}
                </p>
              </div>
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex w-fit items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A047] transition-colors hover:text-[#E4CC7F]"
              >
                <span>Open in Maps</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </motion.div>

            {/* 02 · Email */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
              className="group flex flex-col justify-between rounded-3xl border border-white/12 bg-black/50 p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-[#C5A047]/55 hover:bg-black/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#C5A047]/35 bg-[#C5A047]/10 text-[#C5A047]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                    02 · Email
                  </span>
                </div>
                <h3 className="mt-7 font-cormorant text-2xl font-light uppercase tracking-[0.05em] text-white">
                  Direct Inbox
                </h3>
                <a
                  href={`mailto:${settings.clubEmail}`}
                  className="mt-3 block break-all text-sm leading-6 text-white/75 transition-colors hover:text-[#E4CC7F]"
                >
                  {settings.clubEmail}
                </a>
              </div>
              <a
                href={`mailto:${settings.clubEmail}`}
                className="mt-8 inline-flex w-fit items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A047] transition-colors hover:text-[#E4CC7F]"
              >
                <span>Write to us</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </motion.div>

            {/* 03 · Social Media */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.23, ease: EASE }}
              className="group flex flex-col justify-between rounded-3xl border border-white/12 bg-black/50 p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-[#C5A047]/55 hover:bg-black/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#C5A047]/35 bg-[#C5A047]/10 text-[#C5A047]">
                    <Share2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                    03 · Social Media
                  </span>
                </div>
                <h3 className="mt-7 font-cormorant text-2xl font-light uppercase tracking-[0.05em] text-white">
                  Connect With Us
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {settings.socials.map(({ id, name, handle, href }) => {
                    const Icon = SOCIAL_ICON_MAP[id] || Share2;
                    return (
                    <a
                      key={id}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="group/soc flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 transition-all duration-300 hover:border-[#C5A047]/60 hover:bg-[#C5A047]/10"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-[#C5A047]" />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-white">{name}</p>
                          <p className="truncate font-mono text-[9px] text-white/50">{handle}</p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/35 transition-all duration-300 group-hover/soc:translate-x-0.5 group-hover/soc:-translate-y-0.5 group-hover/soc:text-[#C5A047]" />
                    </a>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── SECTION 3: SCROLL-DRIVEN "LET'S TALK" ZOOM-OUT FROM TOP ── */}
      <LetsTalkZoomSection clubEmail={settings.clubEmail} />
    </main>
  );
}
