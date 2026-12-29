import { motion } from 'framer-motion';
import { ArrowUpRight as ArrowUpRightIcon, Images as ImagesIcon } from 'lucide-react';
import type { GalleryAlbum } from '../../lib/galleryData';

interface AlbumCardProps {
  album: GalleryAlbum;
  featured?: boolean;
  priority?: boolean;
  index?: number;
  onOpen: (album: GalleryAlbum) => void;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AlbumCard({
  album,
  featured = false,
  priority = false,
  index = 0,
  onOpen
}: AlbumCardProps) {
  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <motion.article
      initial={{ opacity: 0, y: 36, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.72, delay: Math.min(index * 0.1, 0.35), ease: EASE }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-4xl border border-white/10 bg-gradient-to-b from-[#151310] via-[#100E0C] to-[#0B0A09] text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] transition-all duration-500 ease-out hover:-translate-y-2 hover:border-[#C5A047]/55 hover:shadow-[0_32px_70px_-24px_rgba(197,160,71,0.22)] ${
        featured ? 'md:grid md:grid-cols-[1.25fr_.75fr]' : ''
      }`}
    >
      {/* Animated top gold hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full shrink-0 origin-left scale-x-[0.22] bg-gradient-to-r from-[#A17F2E] via-[#E4CC7F] to-[#C5A047] opacity-60 transition-all duration-500 ease-out group-hover:scale-x-100 group-hover:opacity-100 md:col-span-full"
      />

      {/* Image stage with zoom, diagonal light sheen & floating badges */}
      <div
        className={`relative overflow-hidden bg-[#161513] ${
          featured ? 'min-h-[360px] md:min-h-[480px]' : 'aspect-[4/3]'
        }`}
      >
        <img
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          src={album.image}
          alt={album.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />

        {/* Diagonal light sheen on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-20deg] transition-transform duration-1000 ease-out group-hover:translate-x-full"
        />

        {/* Soft bottom vignette into card body */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#12100E] via-[#12100E]/40 to-transparent"
        />

        {/* Top-left archival index badge */}
        <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#E4CC7F] backdrop-blur-md transition-colors duration-300 group-hover:border-[#C5A047]/60">
          {indexLabel}
        </span>

        {/* Top-right photo count pill */}
        <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-white/90 backdrop-blur-md transition-colors duration-300 group-hover:border-[#C5A047]/60">
          <ImagesIcon className="h-3.5 w-3.5 text-[#C5A047]" />
          {album.photos}
        </span>
      </div>

      {/* Card body */}
      <div className={`flex flex-1 flex-col ${featured ? 'justify-center p-8 md:p-12' : 'p-6'}`}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A047]">
          {album.avenue}
        </p>
        <h3
          className={`mt-3 font-cormorant font-light uppercase tracking-[0.05em] text-white transition-colors duration-300 group-hover:text-[#E4CC7F] ${
            featured ? 'text-4xl md:text-5xl' : 'text-2xl sm:text-[26px]'
          }`}
        >
          {album.title}
        </h3>
        <p className="mt-3 text-sm leading-7 text-white/65">{album.description}</p>

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs font-mono uppercase tracking-[0.14em] text-white/55">
          <span>{album.date}</span>
          <span className="text-[#C5A047]/80">{album.photos} photos</span>
        </div>

        <button
          type="button"
          onClick={() => onOpen(album)}
          className="group/btn mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-black transition-all duration-300 hover:bg-transparent hover:text-[#E4CC7F]"
        >
          <span>View album</span>
          <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
        </button>
      </div>
    </motion.article>
  );
}
