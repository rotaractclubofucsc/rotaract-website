import { useEffect, useState } from 'react';
import { Facebook as FacebookIcon, Instagram as InstagramIcon, Linkedin as LinkedinIcon, Mail as MailIcon } from 'lucide-react';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import { getLeadershipMembers, fetchLeadershipFromSupabase, LEADERSHIP_VALUES, type LeadershipMember } from '../lib/leadershipData';

const LEADERSHIP_HERO_IMAGE = '/assets/avenues/club_services.png';

function Socials({ member, onDark = false }: { member: LeadershipMember; onDark?: boolean }) {
  const iconBtnClass = onDark
    ? 'flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/70 transition hover:border-gold hover:bg-gold hover:text-ink'
    : 'flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 text-ink/60 transition hover:border-gold hover:bg-gold hover:text-ink dark:border-white/15 dark:text-white/65';

  return (
    <div className="flex items-center justify-center gap-2">
      <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label={`${member.name} on LinkedIn`} className={iconBtnClass}>
        <LinkedinIcon className="h-3.5 w-3.5" />
      </a>
      <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label={`${member.name} on Facebook`} className={iconBtnClass}>
        <FacebookIcon className="h-3.5 w-3.5" />
      </a>
      <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label={`${member.name} on Instagram`} className={iconBtnClass}>
        <InstagramIcon className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function MemberPortrait({
  member,
  priority = false,
  onDark = false
}: {
  member: LeadershipMember;
  priority?: boolean;
  onDark?: boolean;
}) {
  return (
    <article className="group flex h-full flex-col text-center">
      <div className="relative mx-auto flex aspect-[4/5] w-full max-w-[200px] items-end justify-center overflow-hidden">
        <div aria-hidden="true" className="absolute bottom-[10%] h-[72%] w-[72%] rounded-full bg-[#C5A047] transition-transform duration-500 group-hover:scale-105" />
        <img
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          src={member.image}
          alt={member.name}
          className="relative z-10 h-full w-full object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div
        className={`mx-auto flex w-full max-w-[280px] flex-1 flex-col border-t pt-5 ${
          onDark ? 'border-white/15' : 'border-ink/10 dark:border-white/15'
        }`}
      >
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#C5A047]">
          {member.avenue ? `${member.role} · ${member.avenue}` : member.role}
        </p>
        <h3
          className={`mt-2 font-cormorant text-2xl font-light uppercase tracking-[0.04em] ${
            onDark ? 'text-white' : 'text-ink dark:text-white'
          }`}
        >
          {member.name}
        </h3>
        <p
          className={`mt-3 font-cormorant text-lg italic leading-7 ${
            onDark ? 'text-white/75' : 'text-ink/70 dark:text-white/70'
          }`}
        >
          “{member.quote}”
        </p>
        <p
          className={`mt-3 text-sm leading-6 ${
            onDark ? 'text-white/60' : 'text-ink/55 dark:text-white/55'
          }`}
        >
          {member.bio}
        </p>
        <div className="mt-auto flex items-center justify-center gap-3 pt-5">
          <Socials member={member} onDark={onDark} />
          <a
            href={`mailto:rotaractclubofucsc@gmail.com?subject=Message%20for%20${encodeURIComponent(member.name)}`}
            aria-label={`Email ${member.name}`}
            className={
              onDark
                ? 'flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/70 transition hover:border-gold hover:bg-gold hover:text-ink'
                : 'flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 text-ink/60 transition hover:border-gold hover:bg-gold hover:text-ink dark:border-white/15 dark:text-white/65'
            }
          >
            <MailIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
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

      <section id="leadership" className="scroll-mt-28 px-6 pb-24 pt-24 md:pb-32 md:pt-32">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mb-16 max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">Executive committee</p>
            <h2 className="mt-4 font-cormorant text-4xl font-light uppercase tracking-[.06em] md:text-6xl">Team build for brave ideas.</h2>
            <p className="mt-5 leading-8 text-ink/60 dark:text-white/60">Twelve distinct perspectives, aligned around one belief: young people can build the kind of change they want to see.</p>
          </Reveal>
          <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {excoMembers.map((member, index) => <Reveal key={`${member.name}-${index}`} delay={index * 0.04} className="h-full"><MemberPortrait member={member} priority={index < 4} /></Reveal>)}
          </div>
        </div>
      </section>

      <section id="directors-section" className="scroll-mt-20 bg-ink px-6 py-24 text-white md:py-32">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mb-16 max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-gold">Directors</p>
            <h2 className="mt-4 font-cormorant text-4xl font-light uppercase tracking-[.06em] md:text-6xl">Purpose needs its specialists.</h2>
            <p className="mt-5 leading-8 text-white/60">Each director stewards an avenue of service, turning shared intentions into work people can feel.</p>
          </Reveal>
          <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {directorMembers.map((member, index) => <Reveal key={`${member.name}-${member.avenue}-${index}`} delay={index * 0.04} className="h-full"><MemberPortrait member={member} priority={index < 3} onDark /></Reveal>)}
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-24 dark:bg-white/5 md:py-32">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mb-14 max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">What guides us</p>
            <h2 className="mt-4 font-cormorant text-4xl font-light uppercase tracking-[.06em] md:text-5xl">Values that stay when the room gets quiet.</h2>
          </Reveal>
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-3">
            {LEADERSHIP_VALUES.map(({ title, text, icon: Icon }, index) => (
              <Reveal key={title} delay={index * 0.05} className="border-t border-ink/10 pt-6 dark:border-white/15">
                <Icon className="h-7 w-7 text-[#C5A047]" />
                <h3 className="mt-6 font-cormorant text-2xl font-light uppercase tracking-[.04em]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink/60 dark:text-white/60">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </EditorialPageHero>
  );
}
