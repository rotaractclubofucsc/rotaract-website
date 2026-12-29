

import React from 'react';
import { ArrowRight as ArrowRightIcon, CalendarDays as CalendarDaysIcon, Clock3 as Clock3Icon, Facebook as FacebookIcon, Globe2 as Globe2Icon, Instagram as InstagramIcon, Linkedin as LinkedinIcon, Mail as MailIcon, MapPin as MapPinIcon, Phone as PhoneIcon, Youtube as YoutubeIcon } from 'lucide-react';
import { ContactForm } from '../components/contact/ContactForm';
import { FaqList } from '../components/contact/FaqList';
import { Blob } from '../components/ui/Decor';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';

const details = [{ title: 'Club address', text: 'UCSC, 35 Reid Ave, Colombo 00700', icon: MapPinIcon }, { title: 'Email us', text: 'hello@rotaractucsc.org', icon: MailIcon }, { title: 'Call us', text: '+94 11 234 5678', icon: PhoneIcon }, { title: 'Meetings', text: 'Every Thursday · 5:30 PM', icon: CalendarDaysIcon }, { title: 'Venue', text: 'UCSC Student Activity Centre', icon: Clock3Icon }];
const socials = [{ title: 'Instagram', handle: '@rotaractucsc', icon: InstagramIcon, href: 'https://www.instagram.com/' }, { title: 'Facebook', handle: 'Rotaract UCSC', icon: FacebookIcon, href: 'https://www.facebook.com/' }, { title: 'LinkedIn', handle: 'Rotaract UCSC', icon: LinkedinIcon, href: 'https://www.linkedin.com/' }, { title: 'YouTube', handle: 'Rotaract Stories', icon: YoutubeIcon, href: 'https://www.youtube.com/' }];

export function ContactPage() {
  return <EditorialPageHero
    backgroundImage="/10727d3a-30fb-43e1-8b11-25608a02c3e1.jpg"
    backgroundAlt="Rotaractors welcoming visitors on campus"
    heroTitlePrimary="Let’s"
    heroTitleAccent="Connect"
    overviewTitlePrimary="Start a"
    overviewTitleAccent="Conversation"
    overviewSubtitle="Rotaract Club of UCSC · Contact & Partnerships"
    tagline="“The door is always open.”"
    subTagline="Whether you want to collaborate, volunteer, or learn more, we would love to hear from you."
    metrics={[
      { value: 'Thu', label: '5:30 PM Meetings' },
      { value: 'UCSC', label: '35 Reid Ave, Colombo' },
      { value: '8', label: 'Service Avenues' },
      { value: '24h', label: 'Response Target' }
    ]}
    eyebrow="Reach Out"
    leadParagraph="Good things often start with a hello. Reach out with a project idea, partnership proposal, sponsorship inquiry, or volunteering question and the right team will follow up."
    secondaryParagraph="Visit us at the University of Colombo School of Computing Student Activity Centre or drop us a message anytime through our inquiry form."
    actions={[
      { label: 'Send a Message', href: '#contact-form', variant: 'primary' },
      { label: 'Read FAQ', href: '#contact-faq', variant: 'secondary' }
    ]}
    contentClassName="bg-cream text-ink dark:bg-ink dark:text-white"
  >

    <section className="relative mx-auto max-w-6xl px-6 pt-14"><div className="grid gap-4 rounded-3xl sm:rounded-5xl border border-white/50 bg-white/85 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-ink/85 grid-cols-2 sm:grid-cols-3 md:grid-cols-5">{details.map(({ title, text, icon: Icon }, index) => <Reveal key={title} delay={index * .05} className={index === 4 ? 'col-span-2 sm:col-span-1' : ''}><div className="rounded-3xl p-4 sm:p-5 transition hover:bg-navy-500/5 dark:hover:bg-white/5"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-navy-500/10 text-navy-500 dark:bg-gold/15 dark:text-gold"><Icon className="h-5 w-5" /></span><p className="mt-4 sm:mt-5 text-[11px] sm:text-xs font-bold uppercase tracking-[.14em] text-ink/45 dark:text-white/45">{title}</p><p className="mt-1 sm:mt-2 text-xs sm:text-sm font-semibold leading-5 sm:leading-6">{text}</p></div></Reveal>)}</div></section>

    <section id="contact-form" className="relative scroll-mt-24 px-6 py-24 md:py-32"><Blob className="-left-20 top-16 h-80 w-80 bg-gold/25" /><div className="relative mx-auto grid max-w-6xl gap-12 md:grid-cols-[.9fr_1.1fr] md:items-start"><Reveal><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">Start a conversation</p><h2 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">Good things often start with a hello.</h2><p className="mt-6 max-w-md leading-8 text-ink/60 dark:text-white/60">Tell us what brings you here. Whether it is a project idea, a volunteering question or a partnership opportunity, the right person will follow up.</p><div className="mt-10 rounded-4xl bg-ink p-6 text-white"><Globe2Icon className="h-6 w-6 text-gold" /><p className="mt-5 font-display text-xl font-bold">Need directions?</p><p className="mt-2 text-sm leading-6 text-white/60">We meet at UCSC in the heart of Colombo. Plan your visit before you arrive.</p><div className="mt-5 flex flex-wrap gap-3"><a href="https://www.google.com/maps/search/?api=1&query=University+of+Colombo+School+of+Computing" className="rounded-full bg-gold px-4 py-2.5 text-sm font-bold text-ink">Get directions</a><a href="https://www.google.com/maps/search/?api=1&query=University+of+Colombo+School+of+Computing" className="rounded-full border border-white/20 px-4 py-2.5 text-sm font-bold transition hover:border-gold hover:text-gold">Open in Maps</a></div><div className="mt-6 overflow-hidden rounded-3xl border border-white/10"><iframe title="University of Colombo School of Computing map" src="https://www.google.com/maps?q=University%20of%20Colombo%20School%20of%20Computing&output=embed" className="h-48 w-full grayscale contrast-125" loading="lazy" /></div></div></Reveal><Reveal delay={.1}><ContactForm /></Reveal></div></section>

    <section className="bg-ink px-6 py-24 text-white md:py-32"><div className="mx-auto max-w-6xl"><Reveal className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-gold">Find us where you are</p><h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">The social side of service.</h2></div><p className="max-w-sm text-sm leading-7 text-white/60">Follow the in-between moments, project updates and the people behind the work.</p></Reveal><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{socials.map(({ title, handle, icon: Icon, href }, index) => <Reveal key={title} delay={index * .06}><a href={href} className="group block rounded-4xl border border-white/10 bg-white/5 p-6 transition duration-500 hover:-translate-y-2 hover:bg-white/10 hover:shadow-glow"><Icon className="h-8 w-8 text-gold transition-transform duration-300 group-hover:scale-110" /><h3 className="mt-10 font-display text-2xl font-bold">{title}</h3><p className="mt-2 text-sm text-white/55">{handle}</p><span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-gold">Follow along <ArrowRightIcon className="h-4 w-4" /></span></a></Reveal>)}</div></div></section>

    <section id="contact-faq" className="mx-auto max-w-5xl scroll-mt-24 px-6 py-24 md:py-32"><Reveal className="mb-12 text-center"><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">FAQ</p><h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">A few helpful answers.</h2></Reveal><Reveal delay={.08}><FaqList /></Reveal></section>

    <section className="relative overflow-hidden bg-navy-500 px-6 py-24 text-white md:py-28"><div aria-hidden className="absolute -right-24 -top-20 h-96 w-96 rounded-full border-[48px] border-gold/20" /><div className="relative mx-auto flex max-w-6xl flex-col justify-between gap-8 md:flex-row md:items-end"><Reveal className="max-w-2xl"><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-gold">Collaboration starts here</p><h2 className="mt-4 font-display text-4xl font-bold leading-tight md:text-6xl">Let’s make an<br />impact together.</h2><p className="mt-5 leading-7 text-white/75">We welcome thoughtful partnerships, project collaborations and conversations that move communities forward.</p></Reveal><Reveal delay={.1}><a href="mailto:hello@rotaractucsc.org?subject=Partnership%20opportunity" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-4 font-bold text-ink transition hover:-translate-y-1 hover:bg-white">Partner with us <ArrowRightIcon className="h-4 w-4" /></a></Reveal></div></section>
  </EditorialPageHero>;
}