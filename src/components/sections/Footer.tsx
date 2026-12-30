
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import {
  MapPin,
  Mail,
  Phone,
  Instagram,
  Facebook,
  Linkedin,
  ArrowUp } from
'lucide-react';
import { NAV_LINKS } from '../../lib/data';
import {
  fetchSiteSettingsFromSupabase,
  getSiteSettings,
  type SiteSettings
} from '../../lib/siteContentData';
import { useTheme } from '../../lib/theme';

interface FooterSkyConfig {
  skyBg: string;
  isDarkSky: boolean;
  layer5Filter: string;
  layer5Opacity: number;
}

function getFooterSky(pathname: string, isDarkTheme: boolean): FooterSkyConfig {
  if (pathname === '/contact') {
    return {
      skyBg: '#ebe5d8',
      isDarkSky: false,
      layer5Filter: 'none',
      layer5Opacity: 1
    };
  }
  if (pathname === '/' || pathname.startsWith('/avenues')) {
    return {
      skyBg: '#ECECE8',
      isDarkSky: false,
      layer5Filter: 'saturate(0.68) brightness(1.03)',
      layer5Opacity: 0.94
    };
  }
  if (pathname.startsWith('/board')) {
    return isDarkTheme
      ? {
          skyBg: '#141118',
          isDarkSky: true,
          layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
          layer5Opacity: 0.78
        }
      : {
          skyBg: '#FFFFFF',
          isDarkSky: false,
          layer5Filter: 'saturate(0.6) brightness(1.06)',
          layer5Opacity: 0.84
        };
  }
  if (pathname.startsWith('/projects')) {
    return isDarkTheme
      ? {
          skyBg: '#1A1420',
          isDarkSky: true,
          layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
          layer5Opacity: 0.78
        }
      : {
          skyBg: '#FBF8F3',
          isDarkSky: false,
          layer5Filter: 'saturate(0.74) brightness(1.04)',
          layer5Opacity: 0.9
        };
  }
  if (pathname.startsWith('/gallery')) {
    return isDarkTheme
      ? {
          skyBg: '#121114',
          isDarkSky: true,
          layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
          layer5Opacity: 0.78
        }
      : {
          skyBg: '#FBF8F3',
          isDarkSky: false,
          layer5Filter: 'saturate(0.74) brightness(1.04)',
          layer5Opacity: 0.9
        };
  }
  if (pathname === '/blog') {
    return isDarkTheme
      ? {
          skyBg: '#0A0606',
          isDarkSky: true,
          layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
          layer5Opacity: 0.78
        }
      : {
          skyBg: '#ECECE8',
          isDarkSky: false,
          layer5Filter: 'saturate(0.68) brightness(1.03)',
          layer5Opacity: 0.94
        };
  }
  if (pathname.startsWith('/blog/')) {
    return isDarkTheme
      ? {
          skyBg: '#0A0606',
          isDarkSky: true,
          layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
          layer5Opacity: 0.78
        }
      : {
          skyBg: '#ebe5d8',
          isDarkSky: false,
          layer5Filter: 'none',
          layer5Opacity: 1
        };
  }
  return isDarkTheme
    ? {
        skyBg: '#0A0606',
        isDarkSky: true,
        layer5Filter: 'brightness(0.24) contrast(1.25) sepia(0.32)',
        layer5Opacity: 0.78
      }
    : {
        skyBg: '#ebe5d8',
        isDarkSky: false,
        layer5Filter: 'none',
        layer5Opacity: 1
      };
}

const FOOTER_NOISE =
  "data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.78' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='.42'/%3E%3C/svg%3E";

export function Footer() {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const sky = getFooterSky(pathname, theme === 'dark');
  const [settings, setSettings] = useState<SiteSettings>(() => getSiteSettings());
  const [showTop, setShowTop] = useState(false);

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

  const footerSocials = [
    {
      label: 'Instagram',
      href:
        settings.socials.find((s) => s.id === 'instagram')?.href ||
        'https://www.instagram.com/rac_ucsc/',
      Icon: Instagram
    },
    {
      label: 'Facebook',
      href:
        settings.socials.find((s) => s.id === 'facebook')?.href ||
        'https://www.facebook.com/RotaractUCSC/',
      Icon: Facebook
    },
    {
      label: 'LinkedIn',
      href:
        settings.socials.find((s) => s.id === 'linkedin')?.href ||
        'https://lk.linkedin.com/company/rotaractucsc',
      Icon: Linkedin
    }
  ];
  const [isMobile, setIsMobile] = useState(false);
  const landscapeRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: landscapeRef,
    offset: ['start end', 'end start']
  });

  const bottomLayerY = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [-22, -48]);
  const layerThreeY = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [78, -68]);
  const layerTwoY = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [112, -96]);
  const topLayerY = 0;
  const bottomLayerX = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [-8, 8]);
  const layerThreeX = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [16, -16]);
  const layerTwoX = useTransform(scrollYProgress, [0, 1], isMobile ? [0, 0] : [-24, 24]);
  const topLayerX = 0;

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const updateMobileState = () => setIsMobile(mediaQuery.matches);
    updateMobileState();
    mediaQuery.addEventListener('change', updateMobileState);
    return () => mediaQuery.removeEventListener('change', updateMobileState);
  }, []);

  const mistMask = 'linear-gradient(to bottom, transparent 0%, black 26%)';

  const layers = [
    {
      name: 'layer5',
      x: bottomLayerX,
      y: bottomLayerY,
      className: 'z-10',
      imgClass: 'scale-[1.12] sm:scale-[1.35] object-cover object-bottom',
      extraStyle: {
        filter: sky.layer5Filter,
        opacity: sky.layer5Opacity
      }
    },
    {
      name: 'layer3',
      x: layerThreeX,
      y: layerThreeY,
      className: 'z-30',
      imgClass: 'scale-[1.12] sm:scale-[1.35] object-cover object-bottom',
      extraStyle: sky.isDarkSky ? { filter: 'brightness(0.55) contrast(1.2)' } : undefined
    },
    {
      name: 'layer2',
      x: layerTwoX,
      y: layerTwoY,
      className: 'z-40',
      imgClass: 'scale-[1.12] sm:scale-[1.35] object-cover object-bottom',
      extraStyle: sky.isDarkSky ? { filter: 'brightness(0.55) contrast(1.2)' } : undefined
    },
    {
      name: 'mist',
      x: 0,
      y: 0,
      className: sky.isDarkSky
        ? 'z-[45] pointer-events-none opacity-20 mix-blend-screen'
        : 'z-[45] pointer-events-none opacity-40 sm:opacity-55',
      imgClass: sky.isDarkSky
        ? 'scale-[1.18] sm:scale-[1.35] object-cover object-bottom filter blur-[0.3px] sm:blur-none'
        : 'scale-[1.18] sm:scale-[1.35] object-cover object-bottom mix-blend-screen sm:mix-blend-normal filter blur-[0.3px] sm:blur-none',
      extraStyle: {
        maskImage: mistMask,
        WebkitMaskImage: mistMask,
        ...(sky.isDarkSky ? { filter: 'sepia(0.55) brightness(0.75)' } : {})
      }
    },
    {
      name: 'layer1',
      x: topLayerX,
      y: topLayerY,
      className: 'z-50',
      imgClass: 'scale-[1.12] sm:scale-[1.35] object-cover object-bottom',
      extraStyle: undefined
    }
  ];

  return (
    <footer id="contact" className="relative z-20 w-full overflow-hidden bg-[#0A0606] text-white/70">
      <div
        ref={landscapeRef}
        style={{ backgroundColor: sky.skyBg }}
        className="relative isolate h-[17rem] overflow-hidden transition-colors duration-300 sm:h-[24rem] lg:h-[30rem]"
      >
        {/* Subtle low golden-hour horizon glow for dark skies (0% opacity at top seam) */}
        {sky.isDarkSky && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[4]"
            style={{
              background:
                'radial-gradient(ellipse 85% 58% at 50% 92%, rgba(197, 160, 71, 0.22) 0%, rgba(197, 160, 71, 0.07) 42%, transparent 74%)'
            }}
          />
        )}
        {/* Soft gradient into footer background rather than a harsh cut */}
        <div className="absolute inset-x-0 bottom-0 z-[5] h-20 bg-gradient-to-t from-[#0A0606] via-[#0A0606]/95 to-transparent sm:h-32 lg:h-40" />
        {/* Masked paper noise on light skies only so top edge is seamlessly identical to above section */}
        {!sky.isDarkSky && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-35 mix-blend-multiply"
            style={{
              backgroundImage: `url("${FOOTER_NOISE}")`,
              backgroundSize: '180px 180px',
              maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 28%, black 58%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 28%, black 58%)'
            }}
          />
        )}
        {layers.map(({ name, x, y, className, imgClass, extraStyle }) => (
          <motion.img
            key={name}
            loading="lazy"
            decoding="async"
            src={`/assets/footer/${name}.webp`}
            alt=""
            aria-hidden="true"
            style={{ x, y, ...extraStyle }}
            className={`absolute inset-0 h-full w-full max-w-none will-change-transform ${imgClass} ${className}`}
          />
        ))}
      </div>

      <div className="relative z-[80] mx-auto max-w-6xl px-6 py-14 md:py-20">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {/* About */}
          <div>
            <div className="mb-4 flex items-center">
              <img
                loading="lazy"
                decoding="async"
                src="/Logo-White-1.png"
                alt="Rotaract Club of UCSC"
                className="h-16 w-auto object-contain"
              />
            </div>
            <p className="text-sm leading-relaxed">
              A youth-led movement dedicated to service, leadership, and fellowship — creating
              lasting change across our community and beyond.
            </p>
            <div className="mt-5 flex gap-3">
              {footerSocials.map(({ label, href, Icon }) =>
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-navy-500 hover:text-white">
                
                  <Icon className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              {NAV_LINKS.map((link) =>
              <li key={link.href}>
                    <Link to={link.href} className="transition-colors hover:text-[#c5a047]">
                    {link.label}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Get in Touch
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c5a047]" />
                {settings.clubAddress}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 flex-shrink-0 text-[#c5a047]" />
                <a
                  href={`mailto:${settings.clubEmail}`}
                  className="transition-colors hover:text-[#c5a047]"
                >
                  {settings.clubEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 flex-shrink-0 text-[#c5a047]" />
                {settings.clubPhone}
              </li>
            </ul>
            <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-white/10">
              <iframe
                title="Club location map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=79.858%2C6.900%2C79.868%2C6.908&layer=mapnik"
                className="h-28 w-full grayscale"
                loading="lazy" />
              
            </div>
          </div>

        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-sm md:flex-row">
          <p>© {new Date().getFullYear()} Rotaract Club of UCSC. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#contact" className="transition-colors hover:text-[#c5a047]">
              Privacy Policy
            </a>
            <a href="#contact" className="transition-colors hover:text-[#c5a047]">
              Terms of Service
            </a>
          </div>
        </div>
      </div>

      {/* Back to top */}
      <AnimatePresence>
        {showTop &&
        <motion.button
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#c5a047] text-[#003332] shadow-soft transition-transform hover:-translate-y-1">
          
            <ArrowUp className="h-5 w-5" />
          </motion.button>
        }
      </AnimatePresence>
    </footer>);

}