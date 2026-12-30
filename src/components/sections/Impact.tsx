import { useEffect, useRef, useState } from 'react';
import {
  fetchSiteSettingsFromSupabase,
  getSiteSettings,
  type ImpactStatItem
} from '../../lib/siteContentData';
import { Counter } from '../ui/Counter';
import { Reveal } from '../ui/Reveal';
import { Blob } from '../ui/Decor';
import { useInView } from 'framer-motion';

export function Impact() {
  const [visibleStats, setVisibleStats] = useState<ImpactStatItem[]>(
    () => getSiteSettings().homepageStats
  );
  const statsRef = useRef<HTMLDivElement>(null);
  const areStatsInView = useInView(statsRef, { once: true, amount: 0.75 });

  useEffect(() => {
    let active = true;
    const sync = () => setVisibleStats(getSiteSettings().homepageStats);
    sync();
    void fetchSiteSettingsFromSupabase().then((settings) => {
      if (active && settings) setVisibleStats(settings.homepageStats);
    });
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_site_settings_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_site_settings_updated', sync);
    };
  }, []);

  return (
    <section className="golden-hue-wash relative w-full overflow-hidden bg-black pb-20 pt-10 text-[#ECECE8] md:pb-28 md:pt-16">
      <Blob className="-left-20 top-10 h-72 w-72 bg-white/5" />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <Reveal className="mb-14 text-center">
          <p className="whitespace-nowrap font-cormorant text-4xl font-semibold leading-none md:text-5xl">
            <span className="text-[#ECECE8]">Our</span>{' '}
            <span className="text-gold">Impact</span>
          </p>
          <h2 className="mt-3 font-cormorant text-3xl font-semibold text-[#ECECE8] md:text-5xl">
            Numbers that tell our story
          </h2>
        </Reveal>

        <div ref={statsRef} className="mx-auto grid max-w-5xl grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {visibleStats.map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 0.08}
              className="col-span-1"
            >
              <div className="relative flex h-full min-h-[8.5rem] flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#0A0606] p-5 sm:p-7 text-center shadow-none sm:rounded-4xl">
                <p className="whitespace-nowrap font-cormorant text-3xl font-semibold leading-none text-gold sm:text-4xl md:text-5xl">
                  <Counter
                    value={stat.value}
                    prefix={stat.prefix}
                    suffix={stat.suffix}
                    startDelay={i * 180}
                    trigger={areStatsInView}
                  />
                </p>
                <p className="mt-2.5 font-grotesk text-xs sm:text-sm md:text-base font-medium text-[#ECECE8]/60">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>);

}