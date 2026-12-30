import { useEffect, useState } from 'react';
import {
  ArrowLeft as ArrowLeftIcon,
  ArrowUpRight as ArrowUpRightIcon,
  CalendarDays as CalendarDaysIcon,
  CheckCircle2 as CheckCircle2Icon,
  Images as ImagesIcon,
  Users as UsersIcon,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  getProjects,
  getCachedSupabaseProjects,
  fetchProjectsFromSupabase,
  type ProjectCatalogItem,
} from '../lib/impactData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchGalleryAlbumsFromSupabase,
  fetchGalleryPhotosFromSupabase,
  getGalleryAlbums,
  getGalleryPhotos
} from '../lib/galleryData';
import { Reveal } from '../components/ui/Reveal';

export function ProjectDetailPage() {
  const { id } = useParams();
  const initialCached = isSupabaseConfigured ? getCachedSupabaseProjects() : getProjects();
  const [catalog, setCatalog] = useState<ProjectCatalogItem[]>(() => initialCached ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isSupabaseConfigured && initialCached === null
  );
  const [albums, setAlbums] = useState(() => getGalleryAlbums());
  const [photos, setPhotos] = useState(() => getGalleryPhotos());

  useEffect(() => {
    let active = true;
    const syncProjects = () => {
      if (!isSupabaseConfigured) {
        setCatalog(getProjects());
        setIsLoading(false);
        return;
      }

      const cached = getCachedSupabaseProjects();
      const hasCachedMatch = Boolean(id && cached?.some((item) => item.id === id));
      if (cached !== null && hasCachedMatch) {
        setCatalog(cached);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      void fetchProjectsFromSupabase().then((rows) => {
        if (!active) return;
        if (rows !== null) {
          setCatalog(rows.filter((item) => item.visibility !== 'private'));
        } else {
          setCatalog(getProjects());
        }
        setIsLoading(false);
      });
    };
    const syncGallery = () => {
      setAlbums(getGalleryAlbums());
      setPhotos(getGalleryPhotos());
    };
    void fetchGalleryAlbumsFromSupabase().then((rows) => {
      if (active && rows) setAlbums(rows.filter((a) => a.visibility !== 'private'));
    });
    void fetchGalleryPhotosFromSupabase().then((rows) => {
      if (active && rows) setPhotos(rows);
    });
    window.addEventListener('storage', syncProjects);
    window.addEventListener('rotaract_projects_updated', syncProjects);
    window.addEventListener('rotaract_gallery_updated', syncGallery);
    syncProjects();
    return () => {
      active = false;
      window.removeEventListener('storage', syncProjects);
      window.removeEventListener('rotaract_projects_updated', syncProjects);
      window.removeEventListener('rotaract_gallery_updated', syncGallery);
    };
  }, [id]);

  const project = catalog.find((item) => item.id === id);

  if (isLoading && !project) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0A0606] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#C5A047]/25 border-t-[#C5A047]" />
          <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
            Loading project...
          </p>
        </div>
      </main>
    );
  }

  if (!project) return <Navigate to="/projects" replace />;

  // 4-tier gallery album lookup so every project gets a working Gallery Album button
  const titleLower = project.title.toLowerCase();
  const avenueLower = project.avenue.toLowerCase();
  let linkedAlbum = project.galleryAlbumId
    ? albums.find((a) => a.id === project.galleryAlbumId || a.title === project.galleryAlbumId)
    : albums.find((a) => a.linkedProjectId === project.id);

  if (!linkedAlbum) {
    const matchedPhoto = photos.find(
      (p) =>
        p.project.toLowerCase() === titleLower ||
        p.project.toLowerCase().includes(titleLower) ||
        titleLower.includes(p.project.toLowerCase())
    );
    if (matchedPhoto) {
      linkedAlbum = albums.find(
        (a) => a.title.toLowerCase() === matchedPhoto.album.toLowerCase()
      );
    }
  }

  if (!linkedAlbum) {
    linkedAlbum = albums.find(
      (a) =>
        a.avenue.toLowerCase() === avenueLower ||
        (avenueLower.includes('professional') && a.id === 'ideas-motion') ||
        (avenueLower.includes('digital') && a.id === 'ideas-motion')
    );
  }

  const galleryHref = linkedAlbum
    ? `/gallery?album=${encodeURIComponent(linkedAlbum.title)}`
    : '/gallery#gallery-albums';
  const galleryLabel = linkedAlbum
    ? `View Gallery Album · ${linkedAlbum.title}`
    : 'View Project Gallery Album';

  const storyTitle = project.storyTitle || 'Purpose made tangible.';
  const storyParagraphs =
    project.storyParagraphs && project.storyParagraphs.length > 0
      ? project.storyParagraphs
      : [
          `${project.title} is a member-led initiative built around one clear belief: meaningful outcomes start with a community that is invited into the process. From the first planning session to the final handover, our team made space for listening, learning and showing up with care.`,
          'The result is more than an event. It is a lasting connection between Rotaractors, partners and the people whose future this work supports.',
        ];
  const objectives =
    project.objectives && project.objectives.length > 0
      ? project.objectives
      : [
          'Create a welcoming, practical experience for every participant.',
          'Build an outcome that can keep growing after the event ends.',
          'Connect members with partners who share the same purpose.',
        ];
  const organisingTeam = project.organisingTeam || `${project.avenue} Avenue`;

  return (
    <main className="min-h-screen bg-cream text-ink dark:bg-ink dark:text-white">
      <section className="relative isolate min-h-[600px] overflow-hidden px-6 py-20 md:py-28">
        <img
          src={project.image}
          alt={project.title}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/70 to-ink/20" />
        <div className="mx-auto flex min-h-[420px] max-w-6xl flex-col justify-between">
          <Link
            to="/projects"
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/75 transition hover:text-gold"
          >
            <ArrowLeftIcon className="h-4 w-4" /> Back to projects
          </Link>
          <Reveal className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">
                {project.status}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
                {project.avenue}
              </span>
            </div>
            <h1 className="mt-5 font-cormorant text-5xl font-light uppercase tracking-[0.06em] text-white md:text-7xl">
              {project.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-white/75">{project.description}</p>
            <Link
              to={galleryHref}
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-gold bg-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-ink transition hover:bg-transparent hover:text-gold"
            >
              <ImagesIcon className="h-4 w-4" />
              <span>{galleryLabel}</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[1.1fr_.9fr] md:py-28">
        <Reveal>
          <p className="font-grotesk text-sm font-bold uppercase tracking-[0.18em] text-navy-500 dark:text-gold">
            The story
          </p>
          <h2 className="mt-3 font-cormorant text-4xl font-light uppercase tracking-[0.06em]">
            {storyTitle}
          </h2>
          {storyParagraphs.map((paragraph, idx) => (
            <p
              key={idx}
              className={`${idx === 0 ? 'mt-6' : 'mt-5'} leading-8 text-ink/65 dark:text-white/65`}
            >
              {paragraph}
            </p>
          ))}
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Volunteers', value: project.volunteers, icon: UsersIcon },
              { label: 'Moments captured', value: project.photos, icon: ImagesIcon },
              { label: 'Project date', value: project.date, icon: CalendarDaysIcon },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-3xl bg-white p-5 shadow-neu dark:bg-white/5 dark:shadow-none"
              >
                <Icon className="h-5 w-5 text-navy-500 dark:text-gold" />
                <p className="mt-4 font-display text-2xl font-bold">{value}</p>
                <p className="mt-1 text-xs text-ink/55 dark:text-white/55">{label}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal
          delay={0.1}
          className="rounded-5xl bg-[#0A0606] p-8 text-white shadow-soft md:p-10"
        >
          <p className="font-mono text-sm font-bold uppercase tracking-[0.18em] text-gold">
            Objectives
          </p>
          <ul className="mt-8 space-y-5">
            {objectives.map((objective) => (
              <li key={objective} className="flex gap-3 text-sm leading-6 text-white/80">
                <CheckCircle2Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                {objective}
              </li>
            ))}
          </ul>
          <div className="mt-10 border-t border-white/15 pt-7">
            <p className="font-mono text-xs font-bold uppercase tracking-wide text-white/50">
              Organising team
            </p>
            <p className="mt-2 font-cormorant text-2xl font-light uppercase tracking-[0.04em]">
              {organisingTeam}
            </p>
            {project.collaboration && (
              <p className="mt-2 text-sm text-white/65">
                In collaboration with {project.collaboration}
              </p>
            )}
            <Link
              to={galleryHref}
              className="group mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-gold/60 bg-gold/10 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-gold transition-colors duration-300 hover:bg-gold hover:text-black"
            >
              <ImagesIcon className="h-4 w-4" />
              <span>Open Gallery Album</span>
              <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
