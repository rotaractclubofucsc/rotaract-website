import { useEffect, useRef, useState } from 'react';
import { Linkedin as LinkedinIcon, Mail as MailIcon } from 'lucide-react';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import {
  getLeadershipMembers,
  fetchLeadershipFromSupabase,
  normalizeLinkedinUrl,
  LEADERSHIP_VALUES,
  type LeadershipMember
} from '../lib/leadershipData';

const LEADERSHIP_HERO_IMAGE = '/assets/avenues/club_services.webp';
const DEFAULT_CLUB_EMAIL = 'rotaractclubofucsc@gmail.com';
const DEFAULT_CLUB_LINKEDIN = 'https://www.linkedin.com/';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function LeaderSocialLinks({
  member,
  onDark = false
}: {
  member: LeadershipMember;
  onDark?: boolean;
}) {
  const linkedinHref = normalizeLinkedinUrl(member.linkedin) || DEFAULT_CLUB_LINKEDIN;
  const emailAddress = member.email?.trim() || DEFAULT_CLUB_EMAIL;
  const emailHref = `mailto:${emailAddress}?subject=${encodeURIComponent(`Message for ${member.name}`)}`;

  const iconBtnClass = onDark
    ? 'flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/[0.03] text-white/75 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A047] hover:bg-[#C5A047] hover:text-black'
    : 'flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink/70 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A047] hover:bg-[#C5A047] hover:text-black dark:border-white/20 dark:bg-white/[0.04] dark:text-white/75';

  return (
    <div className="flex items-center justify-center gap-2.5">
      <a
        href={linkedinHref}
        target="_blank"
        rel="noreferrer"
        aria-label={`${member.name} on LinkedIn`}
        title={member.linkedin ? `LinkedIn · ${member.name}` : 'Rotaract Club of UCSC on LinkedIn'}
        className={iconBtnClass}
      >
        <LinkedinIcon className="h-3.5 w-3.5" />
      </a>
      <a
        href={emailHref}
        aria-label={`Email ${member.name}`}
        title={emailAddress}
        className={iconBtnClass}
      >
        <MailIcon className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

interface ShowcaseProps {
  id: string;
  sectionIndex: string;
  eyebrow: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  members: LeadershipMember[];
  theme: 'light' | 'dark';
}

function LeadershipHorizontalShowcase({
  id,
  sectionIndex,
  eyebrow,
  titlePrimary,
  titleAccent,
  subtitle,
  members,
  theme
}: ShowcaseProps) {
  const isDark = theme === 'dark';
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const haloRefs = useRef<(HTMLDivElement | null)[]>([]);
  const personRefs = useRef<(HTMLDivElement | null)[]>([]);
  const infoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const accentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const scrollableRef = useRef(1);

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
    if (reducedMotion || members.length <= 1) return;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl) return;

    const count = members.length;
    const scales = new Float32Array(count);
    const cumLeft = new Float32Array(count);
    const cumCenter = new Float32Array(count);

    let stageW = 0;
    let stageH = 0;
    let baseW = 300;
    let baseH = 440;
    let gap = 22;
    let minScale = 0.64;
    let sigma = 1.42;
    let scrollable = 1;

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let lastActiveIdx = -1;

    const readTarget = () => {
      const rect = sectionEl.getBoundingClientRect();
      targetProgress = clamp(-rect.top / scrollable, 0, 1);
    };

    const renderFrame = (p: number) => {
      const c = p * Math.max(0, count - 1);

      let runningLeft = 0;
      for (let i = 0; i < count; i++) {
        const dist = i - c;
        const focus = Math.exp(-(dist * dist) / (2 * sigma * sigma));
        const scale = minScale + (1 - minScale) * focus;
        scales[i] = scale;
        cumLeft[i] = runningLeft;
        const scaledW = baseW * scale;
        cumCenter[i] = runningLeft + scaledW * 0.5;
        runningLeft += scaledW + gap;
      }

      let focalX = stageW * 0.5;
      if (count >= 5 && stageW >= 768) {
        const edgePad = Math.max(40, (stageW - 1280) / 2 + 40);
        const startAnchor = Math.min(stageW * 0.42, Math.max(edgePad + baseW * 0.5, stageW * 0.28));
        const midAnchor = stageW * 0.5;
        const endAnchor = stageW - startAnchor;

        if (p < 0.18) {
          focalX = startAnchor + (midAnchor - startAnchor) * smoothstep(p / 0.18);
        } else if (p > 0.82) {
          focalX = midAnchor + (endAnchor - midAnchor) * smoothstep((p - 0.82) / 0.18);
        } else {
          focalX = midAnchor;
        }
      }

      const i0 = Math.floor(c);
      const i1 = Math.min(count - 1, i0 + 1);
      const frac = c - i0;
      const activeCenter = cumCenter[i0] * (1 - frac) + cumCenter[i1] * frac;
      const shiftX = focalX - activeCenter;

      for (let i = 0; i < count; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        const scale = scales[i];
        const x = shiftX + cumLeft[i];
        const cardRight = x + baseW * scale;

        if (cardRight < -160 || x > stageW + 160) {
          cardEl.style.visibility = 'hidden';
          cardEl.style.opacity = '0';
          cardEl.style.pointerEvents = 'none';
          continue;
        }

        const dist = i - c;
        const focus = Math.exp(-(dist * dist) / (2 * sigma * sigma));

        cardEl.style.visibility = 'visible';
        cardEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
        cardEl.style.opacity = (0.46 + 0.54 * Math.pow(focus, 0.72)).toFixed(3);
        cardEl.style.zIndex = String(Math.round(focus * 100) + 1);
        cardEl.style.pointerEvents = 'auto';

        const haloEl = haloRefs.current[i];
        if (haloEl) {
          const haloScale = 0.76 + 0.28 * focus;
          const haloY = (1 - focus) * 14;
          const haloX = clamp(dist * -6, -16, 16);
          haloEl.style.transform = `translate3d(${haloX.toFixed(2)}px, ${haloY.toFixed(2)}px, 0) scale(${haloScale.toFixed(4)})`;
          haloEl.style.opacity = (0.42 + 0.58 * focus).toFixed(3);
        }

        const personEl = personRefs.current[i];
        if (personEl) {
          const personX = clamp(dist * 9, -22, 22);
          const personY = (1 - focus) * 18;
          const personScale = 0.93 + 0.1 * focus;
          personEl.style.transform = `translate3d(${personX.toFixed(2)}px, ${personY.toFixed(2)}px, 0) scale(${personScale.toFixed(4)})`;
        }

        const infoEl = infoRefs.current[i];
        if (infoEl) {
          const infoY = (1 - focus) * 10;
          infoEl.style.transform = `translate3d(0, ${infoY.toFixed(2)}px, 0)`;
          infoEl.style.opacity = (0.68 + 0.32 * focus).toFixed(3);
        }

        const accentEl = accentRefs.current[i];
        if (accentEl) {
          accentEl.style.transform = `scaleX(${(0.2 + 0.8 * focus).toFixed(3)})`;
          accentEl.style.opacity = (0.25 + 0.75 * focus).toFixed(3);
        }
      }

      const activeIdx = clamp(Math.round(c), 0, count - 1);
      if (activeIdx !== lastActiveIdx && counterRef.current) {
        lastActiveIdx = activeIdx;
        counterRef.current.textContent = pad2(activeIdx + 1);
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.04, p).toFixed(4)})`;
      }

      if (hintRef.current) {
        hintRef.current.style.opacity = String(Math.max(0, 1 - p * 12).toFixed(3));
      }
    };

    const tick = () => {
      rafId = 0;
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.00025) {
        currentProgress = targetProgress;
        renderFrame(currentProgress);
        return;
      }
      currentProgress += diff * 0.14;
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
      baseH = Math.round(Math.max(400, Math.min(stageH - 6, 660)));
      baseW = Math.round(Math.max(270, Math.min(400, baseH * 0.68, stageW - 40)));
      gap = stageW >= 1024 ? 22 : stageW >= 640 ? 16 : 12;
      minScale = stageW >= 1024 ? 0.64 : stageW >= 640 ? 0.7 : 0.78;
      sigma = stageW >= 1024 ? 1.42 : stageW >= 640 ? 1.25 : 1.05;

      scrollable = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
      scrollableRef.current = scrollable;

      for (let i = 0; i < count; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;
        cardEl.style.width = `${baseW}px`;
        cardEl.style.height = `${baseH}px`;
      }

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
  }, [members.length, reducedMotion, isMobile]);

  const handleCardClick = (index: number, e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    const sectionEl = sectionRef.current;
    if (!sectionEl || members.length <= 1) return;
    const sectionTopDoc = sectionEl.getBoundingClientRect().top + window.scrollY;
    const targetY = sectionTopDoc + (index / Math.max(1, members.length - 1)) * scrollableRef.current;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const sectionBgClass = isDark
    ? 'bg-[#060606] text-white'
    : 'bg-cream text-ink dark:bg-ink dark:text-white';

  const cardSurfaceClass = isDark
    ? 'border-white/12 bg-gradient-to-b from-[#171410] via-[#100E0C] to-[#0A0908] shadow-[0_28px_70px_-28px_rgba(0,0,0,0.85)]'
    : 'border-ink/10 bg-[#F7F6F1] shadow-[0_24px_60px_-28px_rgba(12,10,8,0.22)] dark:border-white/10 dark:bg-[#131110]';

  const portraitBackdropClass = isDark
    ? 'bg-[radial-gradient(circle_at_50%_65%,rgba(197,160,71,0.20),transparent_68%)]'
    : 'bg-[radial-gradient(circle_at_50%_65%,rgba(197,160,71,0.16),transparent_68%)]';

  const footerBorderClass = isDark
    ? 'border-white/10'
    : 'border-ink/10 dark:border-white/10';

  if (reducedMotion || members.length <= 1) {
    return (
      <section id={id} className={`relative scroll-mt-24 px-6 py-24 md:py-32 ${sectionBgClass}`}>
        <div className="mx-auto max-w-7xl">
          <Reveal className="mb-14 max-w-2xl">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#C5A047]">
              {sectionIndex} · {eyebrow}
            </p>
            <h2 className="mt-3 font-cormorant text-4xl font-light uppercase tracking-[0.06em] md:text-6xl">
              {titlePrimary} <span className="font-normal text-[#C5A047]">{titleAccent}</span>
            </h2>
            <p className={`mt-4 text-sm leading-7 sm:text-base ${isDark ? 'text-white/60' : 'text-ink/65 dark:text-white/65'}`}>
              {subtitle}
            </p>
          </Reveal>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {members.map((member, index) => (
              <article
                key={member.id || `${member.name}-${index}`}
                className={`group relative flex h-[440px] flex-col overflow-hidden rounded-[26px] border ${cardSurfaceClass}`}
              >
                <div className="h-[2px] w-full bg-[#C5A047]/70" />
                <span
                  className={`absolute left-4 top-3.5 z-20 font-mono text-[10px] tracking-[0.2em] ${
                    isDark ? 'text-white/40' : 'text-ink/40 dark:text-white/40'
                  }`}
                >
                  {pad2(index + 1)}
                </span>
                <div className={`relative flex h-[56%] w-full items-end justify-center overflow-hidden px-4 pt-6 ${portraitBackdropClass}`}>
                  <div
                    aria-hidden="true"
                    className="absolute bottom-[8%] h-[68%] w-[64%] rounded-full border border-[#C5A047]/35"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute bottom-[10%] h-[62%] w-[58%] rounded-full bg-gradient-to-b from-[#E4CC7F] via-[#C5A047] to-[#A17F2E]"
                  />
                  <div className="relative z-10 h-full w-full transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03]">
                    <img
                      loading={sectionIndex === '01' && index < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                      src={member.image}
                      alt={member.name}
                      className="h-full w-full object-contain object-bottom"
                    />
                  </div>
                </div>
                <div className={`flex flex-1 flex-col items-center justify-between border-t px-5 pb-5 pt-4 text-center ${footerBorderClass}`}>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#C5A047]">
                      {member.avenue ? `${member.role} · ${member.avenue}` : member.role}
                    </p>
                    <h3 className={`mt-1.5 font-cormorant text-2xl font-light uppercase leading-tight tracking-[0.04em] ${isDark ? 'text-white' : 'text-ink dark:text-white'}`}>
                      {member.name}
                    </h3>
                    <p className={`mt-2 line-clamp-2 font-cormorant text-base italic leading-snug ${isDark ? 'text-white/75' : 'text-ink/70 dark:text-white/75'}`}>
                      “{member.quote}”
                    </p>
                  </div>
                  <div className="pt-3">
                    <LeaderSocialLinks member={member} onDark={isDark} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const stepPx = isMobile ? 240 : 320;
  const runwayHeight = `calc(100vh + ${(members.length - 1) * stepPx}px)`;

  return (
    <section
      id={id}
      ref={sectionRef}
      style={{ height: runwayHeight }}
      className={`relative scroll-mt-0 overflow-x-clip ${sectionBgClass}`}
    >
      <div className="sticky top-0 flex h-[100dvh] min-h-[620px] w-full flex-col overflow-hidden pb-4 pt-[72px] sm:pb-5 sm:pt-[84px] md:pb-6 md:pt-24">
        {/* Header & Live Progress HUD */}
        <div className="mx-auto flex w-full max-w-7xl shrink-0 flex-col justify-between gap-4 px-6 sm:flex-row sm:items-end sm:px-10">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#C5A047]">
              {sectionIndex} · {eyebrow}
            </p>
            <h2 className="mt-2 font-cormorant text-3xl font-light uppercase leading-[1.06] tracking-[0.06em] sm:text-4xl md:text-5xl">
              {titlePrimary}{' '}
              <span className="font-normal text-[#C5A047]">{titleAccent}</span>
            </h2>
            <p
              className={`mt-2 hidden max-w-xl text-sm leading-6 [@media(min-height:860px)]:block ${
                isDark ? 'text-white/60' : 'text-ink/60 dark:text-white/60'
              }`}
            >
              {subtitle}
            </p>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col sm:items-end sm:gap-2.5">
            <div className="flex items-baseline gap-1 font-mono text-xs uppercase tracking-[0.2em]">
              <span ref={counterRef} className="text-lg font-semibold text-[#C5A047]">
                01
              </span>
              <span className={isDark ? 'text-white/40' : 'text-ink/40 dark:text-white/40'}>
                / {pad2(members.length)}
              </span>
            </div>
            <div
              className={`relative h-[2px] w-28 overflow-hidden rounded-full sm:w-36 ${
                isDark ? 'bg-white/15' : 'bg-ink/15 dark:bg-white/15'
              }`}
            >
              <div
                ref={progressBarRef}
                style={{ transform: 'scaleX(0.04)', transformOrigin: 'left center' }}
                className="absolute inset-0 bg-[#C5A047] will-change-transform"
              />
            </div>
            <p
              ref={hintRef}
              className={`hidden font-mono text-[10px] uppercase tracking-[0.24em] sm:block ${
                isDark ? 'text-white/45' : 'text-ink/45 dark:text-white/45'
              }`}
            >
              Scroll to explore ↓
            </p>
          </div>
        </div>

        {/* Horizontal Gaussian Focal-Wave Stage */}
        <div ref={stageRef} className="relative mt-3 w-full flex-1 select-none">
          {members.map((member, index) => (
            <article
              key={member.id || `${member.name}-${index}`}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              onClick={(e) => handleCardClick(index, e)}
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                width: 300,
                height: 440,
                transformOrigin: 'bottom left',
                willChange: 'transform, opacity'
              }}
              className={`group flex cursor-pointer flex-col overflow-hidden rounded-[26px] border ${cardSurfaceClass}`}
            >
              {/* Top active gold accent hairline */}
              <div
                ref={(el) => {
                  accentRefs.current[index] = el;
                }}
                style={{ transformOrigin: 'center center' }}
                className="h-[2.5px] w-full shrink-0 bg-gradient-to-r from-[#A17F2E] via-[#E4CC7F] to-[#A17F2E]"
              />

              {/* Index mark */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-4 top-3.5 z-20 font-mono text-[10px] tracking-[0.2em] ${
                  isDark ? 'text-white/40' : 'text-ink/40 dark:text-white/40'
                }`}
              >
                {pad2(index + 1)}
              </span>

              {/* Portrait Stage with Layered Gold Halo & Cutout Depth Parallax */}
              <div
                className={`relative flex h-[54%] w-full shrink-0 items-end justify-center overflow-hidden px-2 pt-5 ${portraitBackdropClass}`}
              >
                <div
                  ref={(el) => {
                    haloRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{ willChange: 'transform, opacity' }}
                  className="pointer-events-none absolute bottom-[4%] flex h-[82%] w-[76%] items-center justify-center"
                >
                  <div className="absolute inset-0 rounded-full border border-[#C5A047]/35" />
                  <div className="h-[88%] w-[88%] rounded-full bg-gradient-to-b from-[#E4CC7F] via-[#C5A047] to-[#A17F2E] shadow-[0_12px_40px_rgba(197,160,71,0.28)]" />
                </div>

                <div
                  ref={(el) => {
                    personRefs.current[index] = el;
                  }}
                  style={{ willChange: 'transform', transformOrigin: 'bottom center' }}
                  className="relative z-10 h-full w-full"
                >
                  <div className="h-full w-full transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03]">
                    <img
                      loading={sectionIndex === '01' && index < 3 ? 'eager' : 'lazy'}
                      fetchPriority={sectionIndex === '01' && index === 0 ? 'high' : 'auto'}
                      decoding="async"
                      draggable={false}
                      src={member.image}
                      alt={member.name}
                      className="h-full w-full object-contain object-bottom"
                    />
                  </div>
                </div>
              </div>

              {/* Editorial Card Details — Single Quote Only + LinkedIn & Email Only */}
              <div
                ref={(el) => {
                  infoRefs.current[index] = el;
                }}
                className={`flex min-h-0 flex-1 flex-col items-center justify-between border-t px-4 pb-4 pt-3 text-center ${footerBorderClass}`}
              >
                <div className="w-full min-h-0">
                  <p className="line-clamp-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#C5A047]">
                    {member.avenue ? `${member.role} · ${member.avenue}` : member.role}
                  </p>
                  <h3
                    className={`mt-1 line-clamp-2 font-cormorant text-[20px] font-normal uppercase leading-[1.1] tracking-[0.03em] sm:text-[22px] ${
                      isDark ? 'text-white' : 'text-ink dark:text-white'
                    }`}
                  >
                    {member.name}
                  </h3>
                  <p
                    className={`mt-1.5 line-clamp-2 font-cormorant text-[14px] italic leading-snug sm:text-[15px] ${
                      isDark ? 'text-white/75' : 'text-ink/70 dark:text-white/75'
                    }`}
                  >
                    “{member.quote}”
                  </p>
                </div>

                <div className="relative z-30 shrink-0 pt-2">
                  <LeaderSocialLinks member={member} onDark={isDark} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BoardPage() {
  const [members, setMembers] = useState<LeadershipMember[]>(() => getLeadershipMembers());

  useEffect(() => {
    let active = true;
    const sync = () => {
      setMembers(getLeadershipMembers());
      void fetchLeadershipFromSupabase().then((rows) => {
        if (active && rows) setMembers(rows);
      });
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_leadership_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_leadership_updated', sync);
    };
  }, []);

  const excoMembers = members.filter((m) => m.committee !== 'directors');
  const directorMembers = members.filter((m) => m.committee === 'directors');

  return (
    <EditorialPageHero
      backgroundImage={LEADERSHIP_HERO_IMAGE}
      backgroundAlt="Rotaract Club of UCSC leadership and executive committee"
      heroTitlePrimary="Meet Our"
      heroTitleAccent="Leadership"
      overviewTitlePrimary="Board of"
      overviewTitleAccent="Directors"
      overviewSubtitle="Rotaract Club of UCSC · 2025 / 26 Tenure"
      tagline="“Leadership is service made visible.”"
      subTagline="Curious, grounded young leaders shaping the club’s next chapter with care and courage."
      metrics={[
        { value: String(excoMembers.length), label: 'Executive Committee' },
        { value: String(directorMembers.length), label: 'Avenue Directors' },
        { value: '8', label: 'Avenues of Service' },
        { value: '25/26', label: 'Charter Tenure' }
      ]}
      eyebrow="Stewardship & Vision"
      leadParagraph="Our Executive Committee and Avenue Directors bring together diverse perspectives united by one belief: young people can build the kind of change they want to see."
      secondaryParagraph="Each leader stewards teams, partnerships, and flagship initiatives across campus and beyond—guiding Rotaract UCSC with transparency, empathy, and excellence."
      actions={[
        { label: 'Executive Committee', href: '#leadership', variant: 'primary' },
        { label: 'Avenue Directors', href: '#directors-section', variant: 'secondary' }
      ]}
      contentClassName="bg-cream text-ink dark:bg-ink dark:text-white"
    >
      {/* ── 01 · EXECUTIVE COMMITTEE (Light Editorial Canvas) ── */}
      <div className="bg-cream pt-8 dark:bg-ink md:pt-12">
        <LeadershipHorizontalShowcase
          id="leadership"
          sectionIndex="01"
          eyebrow="Executive Committee"
          titlePrimary="Team Built for"
          titleAccent="Brave Ideas."
          subtitle="Twelve distinct perspectives aligned around one belief: young people can build the change they want to see."
          members={excoMembers}
          theme="light"
        />
      </div>

      {/* ── ARCHITECTURAL SEPARATION BAND BETWEEN EXCOM & DIRECTORS ── */}
      <div
        aria-hidden="true"
        className="relative flex h-28 items-center justify-center bg-gradient-to-b from-cream via-cream/40 to-[#060606] dark:from-ink dark:via-[#0b0a09] dark:to-[#060606] md:h-36"
      >
        <div className="mx-auto flex w-full max-w-5xl items-center gap-5 px-6">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C5A047]/55 to-[#C5A047]/35" />
          <span className="h-2.5 w-2.5 rotate-45 border border-[#C5A047] bg-[#C5A047]/20" />
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C5A047]/55 to-[#C5A047]/35" />
        </div>
      </div>

      {/* ── 02 · AVENUE DIRECTORS (Obsidian Dark Canvas) ── */}
      <div className="bg-[#060606] pb-16 pt-6 md:pb-24 md:pt-10">
        <LeadershipHorizontalShowcase
          id="directors-section"
          sectionIndex="02"
          eyebrow="Avenue Directors"
          titlePrimary="Purpose Needs"
          titleAccent="Its Specialists."
          subtitle="Each director stewards an avenue of service, turning shared intentions into work people can feel."
          members={directorMembers}
          theme="dark"
        />
      </div>

      {/* ── VALUES SECTION ── */}
      <section className="bg-white px-6 py-28 dark:bg-[#141118] md:py-36">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mb-14 max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">
              What guides us
            </p>
            <h2 className="mt-4 font-cormorant text-4xl font-light uppercase tracking-[.06em] md:text-5xl">
              Values that stay when the room gets quiet.
            </h2>
          </Reveal>
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-3">
            {LEADERSHIP_VALUES.map(({ title, text, icon: Icon }, index) => (
              <Reveal
                key={title}
                delay={index * 0.05}
                className="border-t border-ink/10 pt-6 dark:border-white/15"
              >
                <Icon className="h-7 w-7 text-[#C5A047]" />
                <h3 className="mt-6 font-cormorant text-2xl font-light uppercase tracking-[.04em]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-ink/60 dark:text-white/60">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </EditorialPageHero>
  );
}
