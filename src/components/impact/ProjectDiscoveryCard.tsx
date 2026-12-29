import {
  CalendarDays as CalendarDaysIcon,
  Heart as HeartIcon,
  Images as ImagesIcon,
  Users as UsersIcon,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { type ProjectCatalogItem } from '../../lib/impactData';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type ProjectDiscoveryCardProps = {
  project: ProjectCatalogItem;
  index?: number;
};

export function ProjectDiscoveryCard({ project, index = 0 }: ProjectDiscoveryCardProps) {
  const statusStyle =
    project.status === 'Ongoing' ? 'bg-gold text-ink' : 'bg-emerald-500 text-white';
  const staggerDelay = (index % 3) * 0.11;

  return (
    <motion.article
      initial={{ opacity: 0, y: 42, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.68, delay: staggerDelay, ease: EASE }}
      whileHover={{ y: -8, transition: { duration: 0.32, ease: EASE } }}
      className="group relative flex h-full flex-col overflow-hidden rounded-4xl bg-white shadow-neu ring-1 ring-black/5 transition-shadow duration-500 hover:shadow-soft hover:ring-gold/55 dark:bg-white/5 dark:shadow-none dark:ring-white/10 dark:hover:ring-gold/50"
    >
      {/* Poster Image with Zoom-Settle Entrance, Hover Zoom & Sheen Sweep */}
      <Link
        to={`/projects/${project.id}`}
        className="relative block aspect-[4/3] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
      >
        <motion.div
          initial={{ scale: 1.12 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.9, delay: staggerDelay, ease: EASE }}
          className="h-full w-full"
        >
          <img
            loading="lazy"
            src={project.image}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]"
          />
        </motion.div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-70" />

        {/* Subtle diagonal light sheen sweep on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full"
        />

        <span
          className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide shadow-lg ${statusStyle}`}
        >
          {project.status === 'Ongoing' && (
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink motion-reduce:animate-none" />
          )}
          {project.status}
        </span>

        <div className="absolute inset-x-4 bottom-4 flex translate-y-3 items-center justify-between opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            {project.photos} photos
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-navy-500 shadow-md transition-transform duration-300 group-hover:scale-105">
            <HeartIcon className="h-4 w-4" />
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
          <span className="rounded-full bg-navy-500/10 px-2.5 py-1 text-navy-500 dark:bg-gold/15 dark:text-gold">
            {project.avenue}
          </span>
          {project.collaboration && (
            <span className="rounded-full bg-ink/5 px-2.5 py-1 text-ink/55 dark:bg-white/10 dark:text-white/55">
              Collab
            </span>
          )}
        </div>

        <h2 className="mt-4 font-display text-2xl font-bold">{project.title}</h2>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink/60 dark:text-white/60">
          {project.description}
        </p>

        {project.progress && (
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs font-semibold text-ink/50 dark:text-white/50">
              <span>Project progress</span>
              <span>{project.progress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-navy-500/10 dark:bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.85, delay: 0.25, ease: EASE }}
                className="h-full origin-left rounded-full bg-gold"
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between border-t border-ink/5 pt-4 text-xs font-medium text-ink/50 dark:border-white/10 dark:text-white/50">
            <span className="flex items-center gap-1.5">
              <CalendarDaysIcon className="h-3.5 w-3.5" />
              {project.date}
            </span>
            <span className="flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5" />
              {project.volunteers}
            </span>
            <span className="flex items-center gap-1.5">
              <ImagesIcon className="h-3.5 w-3.5" />
              {project.photos}
            </span>
          </div>

          <Link
            to={`/projects/${project.id}`}
            className="relative mt-5 inline-flex items-center pb-0.5 text-sm font-bold text-navy-500 transition-colors hover:text-navy-700 dark:text-gold dark:hover:text-white"
          >
            <span>Read project story</span>
            <span
              aria-hidden
              className="ml-1.5 transition-transform duration-300 group-hover:translate-x-1.5"
            >
              →
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover:scale-x-100"
            />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
