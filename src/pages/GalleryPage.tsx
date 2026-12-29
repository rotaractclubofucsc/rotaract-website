
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight as ArrowRightIcon, Facebook as FacebookIcon, Instagram as InstagramIcon, Linkedin as LinkedinIcon, Play as PlayIcon } from 'lucide-react';
import { AlbumCard } from '../components/gallery/AlbumCard';
import { GalleryFilters, type GalleryFilterValues } from '../components/gallery/GalleryFilters';
import { GalleryMasonry } from '../components/gallery/GalleryMasonry';
import { PhotoLightbox } from '../components/gallery/PhotoLightbox';
import { VideoModal } from '../components/gallery/VideoModal';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import { getGalleryAlbums, getGalleryPhotos, fetchGalleryPhotosFromSupabase, GALLERY_STATS, GALLERY_VIDEOS, SOCIAL_POSTS, type GalleryAlbum, type GalleryPhoto, type GalleryVideo } from '../lib/galleryData';

const initialFilters: GalleryFilterValues = { query: '', event: 'all', avenue: 'all', year: 'all', album: 'all', project: 'all', tag: 'all', sort: 'Latest' };
const quickTags = ['Community Service', 'Club Service', 'International Service', 'Professional Development', 'Finance', 'Public Relations', 'Sports & Recreational', 'Digital Services', 'Installation Ceremony', 'Fellowship', 'Conference', 'Workshop', 'Celebration'];
const GALLERY_HERO_IMAGE = '/assets/avenues/public_relations.webp';

export function GalleryPage() {
  const [searchParams] = useSearchParams();
  const albumParam = searchParams.get('album');
  const [filters, setFilters] = useState<GalleryFilterValues>(() => ({
    ...initialFilters,
    album: albumParam || 'all'
  }));
  const [albums, setAlbums] = useState<GalleryAlbum[]>(() => getGalleryAlbums());
  const [allPhotos, setAllPhotos] = useState<GalleryPhoto[]>(() => getGalleryPhotos());
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<GalleryVideo | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const sync = () => {
      setAlbums(getGalleryAlbums());
      setAllPhotos(getGalleryPhotos());
      void fetchGalleryPhotosFromSupabase().then((rows) => {
        if (active && rows) setAllPhotos(rows);
      });
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_gallery_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_gallery_updated', sync);
    };
  }, []);

  useEffect(() => {
    if (albumParam) {
      setFilters({ ...initialFilters, album: albumParam });
      setTimeout(() => {
        document.getElementById('photo-collection')?.scrollIntoView({ behavior: 'smooth' });
      }, 200);
    }
  }, [albumParam]);

  useEffect(() => {
    setIsLoading(true);
    const timer = window.setTimeout(() => setIsLoading(false), 250);
    return () => window.clearTimeout(timer);
  }, [filters]);

  const options = useMemo(() => ({
    events: unique(allPhotos.map((photo) => photo.event)),
    avenues: unique(allPhotos.map((photo) => photo.avenue)),
    years: unique(allPhotos.map((photo) => photo.year)),
    albums: unique(allPhotos.map((photo) => photo.album)),
    projects: unique(allPhotos.map((photo) => photo.project)),
    tags: quickTags
  }), [allPhotos]);

  const filteredPhotos = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    const photos = allPhotos.filter((photo) => {
      const haystack = `${photo.event} ${photo.avenue} ${photo.album} ${photo.project} ${photo.tags.join(' ')} ${photo.caption}`.toLowerCase();
      return (!query || haystack.includes(query)) && (filters.event === 'all' || photo.event === filters.event) && (filters.avenue === 'all' || photo.avenue === filters.avenue) && (filters.year === 'all' || photo.year === filters.year) && (filters.album === 'all' || photo.album === filters.album) && (filters.project === 'all' || photo.project === filters.project) && (filters.tag === 'all' || photo.tags.includes(filters.tag) || photo.avenue === filters.tag);
    });
    return [...photos].sort((first, second) => {
      if (filters.sort === 'Oldest') return new Date(first.date).getTime() - new Date(second.date).getTime();
      if (filters.sort === 'Most Viewed') return second.views - first.views;
      if (filters.sort === 'Recently Added') return first.id.localeCompare(second.id);
      return new Date(second.date).getTime() - new Date(first.date).getTime();
    });
  }, [filters, allPhotos]);

  const activePhotoIndex = filteredPhotos.findIndex((photo) => photo.id === activePhotoId);
  const showNext = () => {if (filteredPhotos.length) setActivePhotoId(filteredPhotos[(activePhotoIndex + 1 + filteredPhotos.length) % filteredPhotos.length].id);};
  const showPrevious = () => {if (filteredPhotos.length) setActivePhotoId(filteredPhotos[(activePhotoIndex - 1 + filteredPhotos.length) % filteredPhotos.length].id);};
  const openAlbum = (album: GalleryAlbum) => {setFilters({ ...initialFilters, album: album.title });document.getElementById('photo-collection')?.scrollIntoView({ behavior: 'smooth' });};

  return <EditorialPageHero
    backgroundImage={GALLERY_HERO_IMAGE}
    backgroundAlt="Rotaract Club of UCSC visual archive and gallery"
    heroTitlePrimary="Visual"
    heroTitleAccent="Archive"
    overviewTitlePrimary="Our Journey"
    overviewTitleAccent="in Pictures"
    overviewSubtitle="Rotaract Club of UCSC · Gallery"
    tagline="“Every frame preserves a moment of service.”"
    subTagline="Capturing leadership, fellowship, and the bright, unscripted moments that make us a community."
    metrics={GALLERY_STATS.slice(0, 4).map((stat) => ({
      value: `${stat.value.toLocaleString()}${stat.suffix}`,
      label: stat.label
    }))}
    eyebrow="Captured Moments"
    leadParagraph="From installation ceremonies and community outreach drives to late-night workshops and fellowship evenings, our visual archive documents the heart of Rotaract UCSC."
    secondaryParagraph="Browse photographs by event, avenue, album, or year—or step into curated highlight reels that capture the spirit of each milestone."
    actions={[
      { label: 'Explore Collection', href: '#photo-collection', variant: 'primary' },
      { label: 'Event Albums', href: '#gallery-albums', variant: 'secondary' }
    ]}
    contentClassName="bg-cream text-ink dark:bg-ink dark:text-white"
  >

    <GalleryFilters filters={filters} options={options} onChange={setFilters} onClear={() => setFilters(initialFilters)} />

    <section id="photo-collection" className="scroll-mt-28 px-6 py-24 md:py-32"><div className="mx-auto max-w-6xl"><Reveal className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">The collection</p><h2 className="mt-3 font-cormorant text-4xl font-light uppercase tracking-[.06em] md:text-5xl">Every frame, a feeling.</h2></div><p className="font-mono text-xs uppercase tracking-[.12em] text-ink/50 dark:text-white/50">{isLoading ? 'Finding moments…' : `${filteredPhotos.length} photographs shown`}</p></Reveal><GalleryMasonry photos={filteredPhotos} isLoading={isLoading} onOpen={(photo: GalleryPhoto) => setActivePhotoId(photo.id)} onClear={() => setFilters(initialFilters)} /></div></section>

    <section id="gallery-albums" className="scroll-mt-20 bg-ink px-6 py-24 text-white md:py-32"><div className="mx-auto max-w-6xl"><Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-gold">Event albums</p><h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">Stories worth returning to.</h2></div><p className="max-w-sm text-sm leading-7 text-white/60">A living archive of the people, work and celebrations that stay with us.</p></Reveal><div className="grid gap-6 md:grid-cols-3">{albums.map((album, index) => <Reveal key={album.id} delay={index * 0.08}><AlbumCard album={album} onOpen={openAlbum} /></Reveal>)}</div></div></section>

    <section className="bg-white px-6 py-24 dark:bg-white/5 md:py-32"><div className="mx-auto max-w-6xl"><Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">Video highlights</p><h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">Press play on the feeling.</h2></div><p className="max-w-sm text-sm leading-7 text-ink/60 dark:text-white/60">Short films from the moments that moved a room, a campus or a community.</p></Reveal><div className="grid gap-5 md:grid-cols-3">{GALLERY_VIDEOS.map((video, index) => <Reveal key={video.id} delay={index * 0.08}><button type="button" onClick={() => setActiveVideo(video)} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-4xl bg-ink text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-gold"><img loading="lazy" src={video.image} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-ink/45" /><span className="absolute left-5 top-5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">{video.duration}</span><span className="absolute inset-0 flex items-center justify-center"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink shadow-lg transition group-hover:scale-110"><PlayIcon className="ml-0.5 h-5 w-5 fill-current" /></span></span><span className="absolute inset-x-5 bottom-5 font-display text-xl font-bold text-white">{video.title}</span></button></Reveal>)}</div></div></section>

    <section className="px-6 py-24 md:py-32"><div className="mx-auto max-w-6xl"><Reveal className="mb-12 text-center"><p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">Social wall</p><h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">The story keeps moving.</h2></Reveal><div className="grid gap-5 md:grid-cols-3">{SOCIAL_POSTS.map((post, index) => {const Icon = post.platform === 'Instagram' ? InstagramIcon : post.platform === 'Facebook' ? FacebookIcon : LinkedinIcon;return <Reveal key={post.platform} delay={index * 0.08}><a href={post.href} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-4xl bg-white shadow-neu transition duration-500 hover:-translate-y-2 hover:shadow-soft dark:bg-white/5 dark:shadow-none"><div className="relative aspect-[4/3] overflow-hidden"><img loading="lazy" src={post.image} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /><span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy-500"><Icon className="h-5 w-5" /></span></div><div className="p-6"><p className="text-xs font-bold uppercase tracking-[.16em] text-navy-500 dark:text-gold">{post.handle}</p><p className="mt-3 text-sm leading-6 text-ink/65 dark:text-white/65">{post.label}</p><span className="mt-5 inline-flex text-sm font-bold text-navy-500 dark:text-gold">See post <ArrowRightIcon className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" /></span></div></a></Reveal>;})}</div></div></section>

    <PhotoLightbox photos={filteredPhotos} activeId={activePhotoId} onClose={() => setActivePhotoId(null)} onPrevious={showPrevious} onNext={showNext} />
    <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
  </EditorialPageHero>;
}

function unique(values: string[]) {return [...new Set(values)];}