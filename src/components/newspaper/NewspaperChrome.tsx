import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Facebook,
  Instagram,
  Linkedin,
  Menu,
  Moon,
  Printer,
  RotateCw,
  Sun,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { NAV_LINKS } from '../../lib/data';
import { type Article } from '../../lib/blogData';
import { registerTopNav, useDockState, useNewspaper } from './NewspaperContext';
import { getPlateForCategory, padPage } from './newspaperTheme';

/* ── 1. Sleek Newspaper-Styled Top Site Navigation Ribbon ───────────────── */
export function NewspaperTopNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    registerTopNav(headerRef.current);
    return () => registerTopNav(null);
  }, []);

  return (
    <header
      ref={headerRef}
      className="np-no-print sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--np-dock-bg)',
        borderColor: 'rgba(232,227,213,0.16)',
        color: '#E8E3D5'
      }}
    >
      <div className="mx-auto flex h-11 max-w-[1220px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Back to RACUCSC */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-np-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#E8E3D5]/85 transition hover:text-[#EAE06A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#E8E3D5]">RACUCSC</span>
          <span className="hidden text-[#E8E3D5]/40 sm:inline">· UCSC Rotaract</span>
        </Link>

        {/* Center/Right: Site links */}
        <nav className="hidden items-center gap-5 md:flex">
          {NAV_LINKS.map((link) => {
            const href = link.label === 'Avenues' ? '/avenues/club-service' : link.href;
            const isBlog = link.href === '/blog';
            return (
              <Link
                key={link.href}
                to={href}
                className={`font-np-mono text-[10px] uppercase tracking-[0.16em] transition ${
                  isBlog
                    ? 'border-b border-[#EAE06A] pb-0.5 text-[#EAE06A]'
                    : 'text-[#E8E3D5]/65 hover:text-[#E8E3D5]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 border border-[#E8E3D5]/25 px-2.5 py-1 font-np-mono text-[10px] uppercase tracking-[0.16em] text-[#E8E3D5] md:hidden"
          aria-label="Toggle site menu"
        >
          {mobileOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[#E8E3D5]/15 bg-[#0E0F11] md:hidden"
          >
            <div className="grid grid-cols-2 gap-1 px-4 py-3">
              {NAV_LINKS.map((link) => {
                const href = link.label === 'Avenues' ? '/avenues/club-service' : link.href;
                return (
                  <Link
                    key={link.href}
                    to={href}
                    onClick={() => setMobileOpen(false)}
                    className={`border px-3 py-2 font-np-mono text-[10px] uppercase tracking-[0.16em] ${
                      link.href === '/blog'
                        ? 'border-[#EAE06A] text-[#EAE06A]'
                        : 'border-[#E8E3D5]/15 text-[#E8E3D5]/80'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ── 2. Fixed Bottom Press Dock ─────────────────────────────────────────── */
export function PressBottomDock() {
  const {
    edition,
    toggleEdition,
    motionEnabled,
    toggleMotion,
    triggerPressIntro,
    contentsOpen,
    setContentsOpen,
    navigateWithPress
  } = useNewspaper();
  const dockState = useDockState();

  const statusText =
    dockState.pressCopiesPerHour === 'slowing'
      ? 'Press slowing'
      : typeof dockState.pressCopiesPerHour === 'number'
      ? `Press running, ${dockState.pressCopiesPerHour.toLocaleString()} copies an hour`
      : dockState.statusText;

  const pct = Math.max(0, Math.min(100, Math.round(dockState.progress * 100)));

  return (
    <div
      className="np-no-print fixed inset-x-0 bottom-0 z-[60] h-11 border-t backdrop-blur-md"
      style={{
        backgroundColor: 'var(--np-dock-bg)',
        borderColor: 'rgba(232,227,213,0.18)',
        color: '#E8E3D5'
      }}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Left group */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              if (window.location.pathname === '/blog') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                navigateWithPress('/blog', {
                  title: 'The UCSC Blog',
                  pageLabel: 'Page 1 · Front Page',
                  plateColor: '#E8E3D5',
                  direction: 'backward'
                });
              }
            }}
            className="shrink-0 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E8E3D5] transition hover:text-[#EAE06A] sm:text-[11px] sm:tracking-[0.16em]"
          >
            <span className="hidden sm:inline">THE </span>UCSC BLOG
          </button>

          <button
            type="button"
            onClick={() => setContentsOpen(!contentsOpen)}
            className="inline-flex shrink-0 items-center gap-1.5 border border-[#E8E3D5]/25 px-2 py-0.5 font-np-mono text-[10px] uppercase tracking-[0.14em] text-[#E8E3D5] transition hover:border-[#EAE06A] hover:text-[#EAE06A]"
          >
            <BookOpen className="h-3 w-3" />
            <span>Contents</span>
          </button>

          <span className="hidden truncate font-np-mono text-[10px] text-[#E8E3D5]/70 lg:inline">
            {dockState.pageLabel}
          </span>
        </div>

        {/* Center progress & press readout */}
        <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 md:flex">
          <div className="relative h-[6px] w-28 overflow-hidden bg-[#E8E3D5]/15 lg:w-36">
            <div
              className="h-full bg-[#E8E3D5] transition-[width] duration-150"
              style={{ width: `${pct}%` }}
            />
            {/* Tick marks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, transparent 0px, transparent 9px, #0E0F11 9px, #0E0F11 10px)'
              }}
            />
          </div>
          <span className="truncate font-np-mono text-[10px] tracking-[0.04em] text-[#E8E3D5]/78">
            {statusText}
          </span>
        </div>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => triggerPressIntro(true)}
            title="Replay printing press intro"
            aria-label="Replay printing press intro"
            className="inline-flex items-center gap-1 border border-[#E8E3D5]/20 px-1.5 py-0.5 font-np-mono text-[10px] uppercase tracking-[0.12em] text-[#E8E3D5]/85 transition hover:border-[#EAE06A] hover:text-[#EAE06A] sm:border-0 sm:px-0 sm:py-0"
          >
            <RotateCw className="h-3 w-3" />
            <span className="hidden lg:inline">PRESS view</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="Print broadsheet copy"
            className="hidden items-center gap-1 font-np-mono text-[10px] uppercase tracking-[0.12em] text-[#E8E3D5]/80 transition hover:text-[#EAE06A] sm:inline-flex"
          >
            <Printer className="h-3 w-3" />
            <span className="hidden xl:inline">PRINT a copy</span>
          </button>

          <button
            type="button"
            onClick={toggleMotion}
            className="border border-[#E8E3D5]/20 px-2 py-0.5 font-np-mono text-[10px] uppercase tracking-[0.1em] text-[#E8E3D5]/85 transition hover:border-[#66C3E5] hover:text-[#66C3E5]"
          >
            <span className="sm:hidden">FX </span>
            <span className="hidden sm:inline">Motion </span>
            {motionEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={toggleEdition}
            className="inline-flex items-center gap-1 border border-[#E8E3D5]/25 px-2 py-0.5 font-np-mono text-[10px] uppercase tracking-[0.1em] text-[#E8E3D5] transition hover:border-[#EAE06A] hover:text-[#EAE06A]"
          >
            {edition === 'night' ? (
              <>
                <Moon className="h-3 w-3" />
                <span className="hidden sm:inline">NIGHT</span>
              </>
            ) : (
              <>
                <Sun className="h-3 w-3" />
                <span className="hidden sm:inline">DAY</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 3. Slide-Up Broadsheet Contents Drawer ─────────────────────────────── */
export function ContentsDrawer({ articles }: { articles: Article[] }) {
  const { contentsOpen, setContentsOpen, navigateWithPress } = useNewspaper();

  return (
    <AnimatePresence>
      {contentsOpen && (
        <>
          <motion.div
            className="np-no-print fixed inset-0 z-[65] bg-black/65 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setContentsOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-label="Edition Contents"
            className="np-no-print fixed inset-x-0 bottom-11 z-[70] mx-auto max-h-[78vh] max-w-[1180px] overflow-y-auto border-x border-t p-6 shadow-2xl sm:p-8"
            style={{
              backgroundColor: 'var(--np-paper)',
              borderColor: 'var(--np-rule-strong)',
              color: 'var(--np-ink)'
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--np-rule-strong)' }}>
              <div>
                <p className="font-np-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Edition Index · RACUCSC
                </p>
                <h2 className="mt-1 font-np-display text-3xl sm:text-4xl">The UCSC Blog Contents</h2>
              </div>
              <button
                type="button"
                onClick={() => setContentsOpen(false)}
                className="border p-2 transition hover:border-[#EAE06A] hover:text-[#EAE06A]"
                style={{ borderColor: 'var(--np-rule)' }}
                aria-label="Close contents"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid gap-8 md:grid-cols-12">
              {/* Quick Sections */}
              <div className="space-y-3 md:col-span-4">
                <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Edition Sections
                </p>
                <div className="flex flex-col border-t" style={{ borderColor: 'var(--np-rule)' }}>
                  {[
                    { label: 'Front Page & Top 3', action: () => navigateWithPress('/blog', { title: 'The UCSC Blog', pageLabel: 'Page 1 · Front', plateColor: '#E8E3D5', direction: 'backward' }) },
                    { label: 'Latest Dispatches', action: () => { setContentsOpen(false); document.getElementById('latest-dispatches')?.scrollIntoView({ behavior: 'smooth' }); } },
                    { label: 'RACUCSC Projects', action: () => navigateWithPress('/projects', { title: 'Projects', pageLabel: 'RACUCSC', plateColor: '#EAE06A' }) },
                    { label: 'Pitch a Story (Contact)', action: () => navigateWithPress('/contact', { title: 'Contact Desk', pageLabel: 'RACUCSC', plateColor: '#66C3E5' }) }
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="flex items-center justify-between border-b py-2.5 text-left font-np-serif text-sm transition hover:pl-1.5 hover:text-[#66C3E5]"
                      style={{ borderColor: 'var(--np-rule)' }}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Full numbered article index */}
              <div className="md:col-span-8">
                <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--np-ink-faint)' }}>
                  Published Stories ({articles.length})
                </p>
                <div className="mt-3 grid gap-x-6 border-t sm:grid-cols-2" style={{ borderColor: 'var(--np-rule)' }}>
                  {articles.map((article, idx) => {
                    const plate = getPlateForCategory(article.category, idx);
                    const pg = padPage(idx + 1);
                    return (
                      <button
                        key={article.id}
                        type="button"
                        onClick={() =>
                          navigateWithPress(`/blog/${article.id}`, {
                            title: article.title,
                            pageLabel: `Page ${pg} · ${article.category}`,
                            plateColor: plate.color
                          })
                        }
                        className="group flex items-start gap-3 border-b py-3 text-left transition"
                        style={{ borderColor: 'var(--np-rule)' }}
                      >
                        <span
                          className="mt-0.5 shrink-0 px-1.5 py-0.5 font-np-mono text-[10px] font-semibold text-[#18191B]"
                          style={{ backgroundColor: plate.color }}
                        >
                          {pg}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-np-display text-xl leading-tight group-hover:text-[#EAE06A]">
                            {article.title}
                          </p>
                          <p className="mt-0.5 font-np-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--np-ink-faint)' }}>
                            {article.category} · {article.date}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ── 4. Broadsheet Colophon Footer ──────────────────────────────────────── */
export function NewspaperColophon() {
  return (
    <footer
      className="mt-16 border-t-2 pb-20 pt-10"
      style={{ borderColor: 'var(--np-rule-strong)' }}
    >
      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="font-np-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: 'var(--np-ink-faint)' }}>
            Colophon &amp; Imprint
          </p>
          <p className="mt-2 font-np-display text-4xl leading-none sm:text-5xl">
            The UCSC Blog
          </p>
          <p className="mt-3 max-w-sm font-np-serif text-sm leading-relaxed" style={{ color: 'var(--np-ink-muted)' }}>
            Published by the Rotaract Club of University of Colombo School of Computing (RACUCSC),
            Reid Avenue, Colombo 07. Printed digitally with pride for young changemakers.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
          <div>
            <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
              Explore RACUCSC
            </p>
            <ul className="mt-3 space-y-1.5 font-np-serif text-sm" style={{ color: 'var(--np-ink-muted)' }}>
              {NAV_LINKS.slice(0, 5).map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.label === 'Avenues' ? '/avenues/club-service' : link.href}
                    className="transition hover:text-[#EAE06A]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
              Connect
            </p>
            <ul className="mt-3 space-y-1.5 font-np-serif text-sm" style={{ color: 'var(--np-ink-muted)' }}>
              <li>
                <a
                  href="https://www.instagram.com/rac_ucsc/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#E88CAB]"
                >
                  <Instagram className="h-3.5 w-3.5" /> Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/RotaractUCSC/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#66C3E5]"
                >
                  <Facebook className="h-3.5 w-3.5" /> Facebook
                </a>
              </li>
              <li>
                <a
                  href="https://lk.linkedin.com/company/rotaractucsc"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#EAE06A]"
                >
                  <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                </a>
              </li>
            </ul>
          </div>

          <div className="col-span-2 flex flex-col justify-between sm:col-span-1">
            <div>
              <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--np-ink-faint)' }}>
                Editorial Desk
              </p>
              <Link
                to="/contact"
                className="mt-3 inline-flex items-center gap-1 font-np-serif text-sm underline underline-offset-4 transition hover:text-[#66C3E5]"
              >
                Pitch a story <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="mt-6 inline-flex w-fit items-center gap-1.5 border px-3 py-1.5 font-np-mono text-[10px] uppercase tracking-[0.16em] transition hover:border-[#EAE06A] hover:text-[#EAE06A]"
              style={{ borderColor: 'var(--np-rule)' }}
            >
              Back to Top <ArrowUp className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      <div
        className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-4 font-np-mono text-[10px] uppercase tracking-[0.16em]"
        style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-faint)' }}
      >
        <span>© {new Date().getFullYear()} Rotaract Club of UCSC</span>
        <span>Set in Instrument Serif · Newsreader · IBM Plex Mono</span>
      </div>
    </footer>
  );
}
