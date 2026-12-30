import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { Play as PlayIcon } from 'lucide-react';
import { AlbumCard } from '../components/gallery/AlbumCard';
import { PhotoLightbox } from '../components/gallery/PhotoLightbox';
import { ScatteredGalleryShowcase } from '../components/gallery/ScatteredGalleryShowcase';
import { VideoModal } from '../components/gallery/VideoModal';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import {
  getGalleryAlbums,
  getGalleryPhotos,
  getGalleryVideos,
  fetchGalleryAlbumsFromSupabase,
  fetchGalleryPhotosFromSupabase,
  fetchGalleryVideosFromSupabase,
  GALLERY_STATS,
  type GalleryAlbum,
  type GalleryPhoto,
  type GalleryVideo
} from '../lib/galleryData';

const GALLERY_HERO_IMAGE = '/assets/heroes/gallery_hero.webp';

export function GalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const albumParam = searchParams.get('album');
  const [activeAlbum, setActiveAlbum] = useState<string | null>(() => albumParam);
  const [albums, setAlbums] = useState<GalleryAlbum[]>(() => getGalleryAlbums());
  const [allPhotos, setAllPhotos] = useState<GalleryPhoto[]>(() => getGalleryPhotos());
  const [videos, setVideos] = useState<GalleryVideo[]>(() => getGalleryVideos());
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<GalleryVideo | null>(null);

  useEffect(() => {
    let active = true;
    const syncLocal = () => {
      setAlbums(getGalleryAlbums());
      setAllPhotos(getGalleryPhotos());
      setVideos(getGalleryVideos());
    };
    syncLocal();
    void fetchGalleryAlbumsFromSupabase().then((rows) => {
      if (active && rows) setAlbums(rows.filter((a) => a.visibility !== 'private'));
    });
    void fetchGalleryPhotosFromSupabase().then((rows) => {
      if (active && rows) setAllPhotos(rows);
    });
    void fetchGalleryVideosFromSupabase().then((rows) => {
      if (active && rows) setVideos(rows);
    });
    window.addEventListener('storage', syncLocal);
    window.addEventListener('rotaract_gallery_updated', syncLocal);
    return () => {
      active = false;
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('rotaract_gallery_updated', syncLocal);
    };
  }, []);

  useEffect(() => {
    if (albumParam) {
      setActiveAlbum(albumParam);
      setTimeout(() => {
        document.getElementById('photo-collection')?.scrollIntoView({ behavior: 'smooth' });
      }, 200);
    }
  }, [albumParam]);

  const visiblePhotos = useMemo(() => {
    const filtered = activeAlbum
      ? allPhotos.filter((photo) => photo.album.toLowerCase() === activeAlbum.toLowerCase())
      : allPhotos;
    return [...filtered].sort(
      (first, second) => new Date(second.date).getTime() - new Date(first.date).getTime()
    );
  }, [allPhotos, activeAlbum]);

  const activePhotoIndex = visiblePhotos.findIndex((photo) => photo.id === activePhotoId);
  const showNext = () => {
    if (visiblePhotos.length) {
      setActivePhotoId(
        visiblePhotos[(activePhotoIndex + 1 + visiblePhotos.length) % visiblePhotos.length].id
      );
    }
  };
  const showPrevious = () => {
    if (visiblePhotos.length) {
      setActivePhotoId(
        visiblePhotos[(activePhotoIndex - 1 + visiblePhotos.length) % visiblePhotos.length].id
      );
    }
  };

  const openAlbum = (album: GalleryAlbum) => {
    setActiveAlbum(album.title);
    document.getElementById('photo-collection')?.scrollIntoView({ behavior: 'smooth' });
  };

  const clearAlbum = () => {
    setActiveAlbum(null);
    if (albumParam) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <EditorialPageHero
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
      secondaryParagraph="Scroll through drifting archival prints in their original colours, click any frame to expand, or explore curated event albums and highlight reels below."
      actions={[
        { label: 'Explore Collection', href: '#photo-collection', variant: 'primary' },
        { label: 'Event Albums', href: '#gallery-albums', variant: 'secondary' }
      ]}
      contentClassName="bg-[#080809] text-white"
    >
      <ScatteredGalleryShowcase
        photos={visiblePhotos}
        activeAlbum={activeAlbum}
        onClearAlbum={clearAlbum}
        onOpenPhoto={(photo: GalleryPhoto) => setActivePhotoId(photo.id)}
      />

      <section
        id="gallery-albums"
        className="relative scroll-mt-20 overflow-x-clip border-t border-[#C5A047]/20 bg-[#080809] px-6 py-24 text-white md:py-32"
      >
        {/* Subtle radial gold ambient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(197,160,71,0.09)_0%,rgba(8,8,9,0)_62%)]"
        />

        <div className="relative mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end"
          >
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-[#C5A047]">
                Event albums
              </p>
              <h2 className="mt-3 font-cormorant text-4xl font-light uppercase tracking-[0.06em] text-white md:text-6xl">
                Stories Worth <span className="font-normal text-[#C5A047]">Returning To.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-white/60">
              A living archive of the people, work and celebrations that stay with us.
            </p>
          </motion.div>

          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="mb-12 h-px w-full origin-left bg-gradient-to-r from-[#C5A047]/65 via-white/15 to-transparent"
          />

          <div className="grid gap-6 md:grid-cols-3">
            {albums.map((album, index) => (
              <AlbumCard key={album.id} album={album} index={index} onOpen={openAlbum} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream px-6 py-24 text-ink dark:bg-[#121114] dark:text-white md:py-32">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="font-grotesk text-sm font-bold uppercase tracking-[.2em] text-navy-500 dark:text-gold">
                Video highlights
              </p>
              <h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">
                Press play on the feeling.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-ink/60 dark:text-white/60">
              Short films from the moments that moved a room, a campus or a community.
            </p>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {videos.map((video, index) => (
              <Reveal key={video.id} delay={index * 0.08}>
                <button
                  type="button"
                  onClick={() => setActiveVideo(video)}
                  className="group relative block aspect-[4/3] w-full overflow-hidden rounded-4xl bg-ink text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-gold"
                >
                  <img
                    loading="lazy"
                    decoding="async"
                    src={video.image}
                    alt=""
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-ink/45" />
                  <span className="absolute left-5 top-5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                    {video.duration}
                  </span>
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink shadow-lg transition group-hover:scale-110">
                      <PlayIcon className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </span>
                  <span className="absolute inset-x-5 bottom-5 font-display text-xl font-bold text-white">
                    {video.title}
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PhotoLightbox
        photos={visiblePhotos}
        activeId={activePhotoId}
        onClose={() => setActivePhotoId(null)}
        onPrevious={showPrevious}
        onNext={showNext}
      />
      <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
    </EditorialPageHero>
  );
}
