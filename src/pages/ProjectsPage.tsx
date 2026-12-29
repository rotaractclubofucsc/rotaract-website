import React, { useEffect, useMemo, useState } from 'react';
import { ProjectDiscoveryCard } from '../components/impact/ProjectDiscoveryCard';
import { ProjectFilterPanel, type ProjectFilters } from '../components/impact/ProjectFilterPanel';
import { EditorialPageHero } from '../components/ui/EditorialPageHero';
import { Reveal } from '../components/ui/Reveal';
import {
  getProjects,
  getCachedSupabaseProjects,
  fetchProjectsFromSupabase,
  type ProjectCatalogItem
} from '../lib/impactData';
import { isSupabaseConfigured } from '../lib/supabase';

const initialFilters: ProjectFilters = { query: '', year: 'All years', avenue: 'All avenues', category: 'All categories', status: 'All status', collaboration: false, sort: 'Latest' };
const PROJECTS_HERO_IMAGE = '/assets/avenues/professional_development.png';

export function ProjectsPage() {
  const [filters, setFilters] = useState<ProjectFilters>(initialFilters);
  const initialCached = isSupabaseConfigured ? getCachedSupabaseProjects() : getProjects();
  const [catalog, setCatalog] = useState<ProjectCatalogItem[]>(() => initialCached ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isSupabaseConfigured && initialCached === null
  );

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!isSupabaseConfigured) {
        setCatalog(getProjects());
        setIsLoading(false);
        return;
      }

      const cached = getCachedSupabaseProjects();
      if (cached !== null) {
        setCatalog(cached);
        setIsLoading(false);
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
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rotaract_projects_updated', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      window.removeEventListener('rotaract_projects_updated', sync);
    };
  }, []);

  const projects = useMemo(() => {
    const query = filters.query.toLowerCase().trim();
    const filtered = catalog.filter((project) => (!query || `${project.title} ${project.description} ${project.avenue} ${project.category}`.toLowerCase().includes(query)) && (filters.year === 'All years' || project.year === filters.year) && (filters.avenue === 'All avenues' || project.avenue === filters.avenue) && (filters.category === 'All categories' || project.category === filters.category) && (filters.status === 'All status' || project.status === filters.status) && (!filters.collaboration || Boolean(project.collaboration)));
    return [...filtered].sort((a, b) => {
      if (filters.sort === 'Most Popular' || filters.sort === 'Most Viewed') return b.likes - a.likes;
      if (filters.sort === 'Oldest') return a.year.localeCompare(b.year);
      return b.year.localeCompare(a.year);
    });
  }, [filters, catalog]);

  return (
    <EditorialPageHero
      backgroundImage={PROJECTS_HERO_IMAGE}
      backgroundAlt="Rotaract Club of UCSC projects and impact initiatives"
      heroTitlePrimary="Our"
      heroTitleAccent="Projects"
      overviewTitlePrimary="Impact"
      overviewTitleAccent="Archive"
      overviewSubtitle="Rotaract Club of UCSC · Projects Catalog"
      tagline="“Every project is a shared signature.”"
      subTagline="Discover the initiatives, people, and moments turning intention into visible change."
      metrics={[
        { value: '40', label: 'Total Projects' },
        { value: '34', label: 'Ongoing' },
        { value: '10', label: 'Collaborations' },
        { value: '450+', label: 'Volunteer Hours' }
      ]}
      eyebrow="Mandate & Impact"
      leadParagraph="Across every avenue of service, our members design and deliver initiatives that create tangible, lasting value for undergraduates, local communities, and international partners."
      secondaryParagraph="Explore our complete archive by avenue, year, category, or status to see the stories, milestones, and teams behind each initiative."
      actions={[
        { label: 'Explore Projects', href: '#projects-catalog', variant: 'primary' },
        { label: 'Explore Avenues', to: '/avenues/club-service', variant: 'secondary' }
      ]}
      contentClassName="bg-cream pb-24 pt-14 text-ink dark:bg-ink dark:text-white"
    >
      <ProjectFilterPanel filters={filters} onChange={setFilters} resultCount={projects.length} />
      <section className="mx-auto max-w-6xl px-6 pt-20">
        <Reveal className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="font-grotesk text-sm font-bold uppercase tracking-[0.18em] text-navy-500 dark:text-gold">Selected stories</p><h2 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">Explore the work.</h2></div><p className="max-w-sm text-sm leading-6 text-ink/55 dark:text-white/55">Open a project to see the people, milestones and details behind the impact.</p></Reveal>
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="animate-pulse overflow-hidden rounded-4xl border border-black/5 bg-white shadow-soft dark:border-white/10 dark:bg-white/5"
              >
                <div className="aspect-[16/10] bg-black/10 dark:bg-white/10" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-1/3 rounded bg-black/10 dark:bg-white/10" />
                  <div className="h-6 w-4/5 rounded bg-black/10 dark:bg-white/10" />
                  <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length > 0 ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{projects.map((project, index) => <Reveal key={project.id} delay={index * 0.06}><ProjectDiscoveryCard project={project} /></Reveal>)}</div> : <div className="rounded-5xl border border-dashed border-navy-500/25 bg-white/60 px-8 py-20 text-center dark:bg-white/5"><p className="font-display text-2xl font-bold">No project stories match those filters.</p><button type="button" onClick={() => setFilters(initialFilters)} className="mt-5 text-sm font-bold text-navy-500 dark:text-gold">Clear filters</button></div>}
      </section>
    </EditorialPageHero>);

}