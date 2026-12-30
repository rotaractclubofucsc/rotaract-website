import { isSupabaseConfigured, supabase } from './supabase';

export interface SeedTableReport {
  table: string;
  count: number;
  ok: boolean;
  error?: string;
}

export async function seedAllDefaultsToSupabase(): Promise<SeedTableReport[]> {
  if (!isSupabaseConfigured) {
    return [
      {
        table: 'supabase',
        count: 0,
        ok: false,
        error: 'Supabase credentials are not configured in .env.'
      }
    ];
  }

  const [blogMod, impactMod, galleryMod, leaderMod, siteMod] = await Promise.all([
    import('./blogData'),
    import('./impactData'),
    import('./galleryData'),
    import('./leadershipData'),
    import('./siteContentData')
  ]);

  const reports: SeedTableReport[] = [];

  const runUpsert = async (table: string, rows: Record<string, unknown>[], onConflict = 'id') => {
    if (!rows.length) {
      reports.push({ table, count: 0, ok: true });
      return;
    }
    const { error } = await supabase.from(table).upsert(rows, { onConflict });
    if (error) {
      reports.push({ table, count: 0, ok: false, error: error.message });
    } else {
      reports.push({ table, count: rows.length, ok: true });
    }
  };

  // 1. Articles
  await runUpsert(
    'articles',
    blogMod.ARTICLES.map((a) => ({
      id: a.id,
      title: a.title,
      subtitle: a.subtitle || null,
      category: a.category,
      tags: a.tags || [],
      reading_time: a.readingTime || '5 min read',
      excerpt: a.excerpt || '',
      author_name: a.authorDetails?.name || a.author,
      author_role: a.authorDetails?.role || '',
      author_avatar: a.authorDetails?.avatar || '',
      author_bio: a.authorDetails?.bio || null,
      published_date: a.date,
      year: a.year,
      image_url: a.image,
      image_caption: a.imageCaption || null,
      popular_views: a.popular || 0,
      likes: a.likes || 0,
      saves: a.saves || 0,
      body: a.body || a.content.join('\n\n'),
      visibility: a.visibility || 'public',
      sections: a.sections || [],
      status: 'published'
    }))
  );

  // 2. Projects
  await runUpsert(
    'projects',
    impactMod.PROJECT_CATALOG.map((p, idx) => ({
      id: p.id,
      name: p.title,
      category: p.category,
      avenue: p.avenue,
      status: p.status,
      date: p.date,
      year: p.year,
      description: p.description,
      image_url: p.image,
      volunteers: String(p.volunteers),
      photos_count: String(p.photos),
      collaboration: p.collaboration || null,
      visibility: p.visibility || 'public',
      likes: p.likes || 0,
      organising_team: p.organisingTeam || null,
      story_title: p.storyTitle || null,
      story_paragraphs: p.storyParagraphs || [],
      objectives: p.objectives || [],
      gallery_album_id: p.galleryAlbumId || null,
      featured: idx < 3,
      order_index: idx
    }))
  );

  // 3. Gallery Albums
  await runUpsert(
    'gallery_albums',
    galleryMod.GALLERY_ALBUMS.map((a, idx) => ({
      id: a.id,
      title: a.title,
      date: a.date,
      avenue: a.avenue,
      photos_count: a.photos,
      description: a.description,
      image_url: a.image,
      visibility: a.visibility || 'public',
      linked_project_id: a.linkedProjectId || null,
      order_index: idx
    }))
  );

  // 4. Gallery Photos
  await runUpsert(
    'gallery_photos',
    galleryMod.GALLERY_PHOTOS.map((p, idx) => ({
      id: p.id,
      image_url: p.image,
      event_name: p.event,
      avenue: p.avenue,
      album: p.album,
      date: p.date,
      year: p.year,
      project: p.project,
      caption: p.caption,
      photographer: p.photographer || 'Rotaract Media',
      aspect: p.aspect || 'landscape',
      tags: p.tags || [],
      views: p.views || 0,
      order_index: idx
    }))
  );

  // 5. Gallery Videos
  await runUpsert(
    'gallery_videos',
    galleryMod.GALLERY_VIDEOS.map((v, idx) => ({
      id: v.id,
      title: v.title,
      duration: v.duration,
      image_url: v.image,
      youtube_id: v.youtubeId,
      order_index: idx
    }))
  );

  // 6. Leadership Members
  const leaders = [
    ...leaderMod.EXECUTIVE_COMMITTEE.map((m, i) => ({
      ...m,
      id: m.id || `exco-${i + 1}`,
      committee: 'exco' as const
    })),
    ...leaderMod.DIRECTORS.map((m, i) => ({
      ...m,
      id: m.id || `dir-${i + 1}`,
      committee: 'directors' as const
    }))
  ];
  await runUpsert(
    'leadership_members',
    leaders.map((m, idx) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      avenue: m.avenue || null,
      committee: m.committee,
      image_url: m.image,
      quote: m.quote,
      bio: m.bio,
      linkedin_url: m.linkedin || null,
      email: m.email || null,
      order_index: idx
    }))
  );

  // 7. Events
  await runUpsert(
    'events',
    siteMod.getEvents().map((ev, idx) => ({
      id: ev.id,
      title: ev.title,
      avenue: ev.avenue,
      subtitle: ev.subtitle || null,
      date_label: ev.date,
      target_date: ev.targetDate,
      location: ev.location,
      image_url: ev.image,
      order_index: idx
    }))
  );

  // 8. Testimonials
  await runUpsert(
    'testimonials',
    siteMod.DEFAULT_TESTIMONIALS.map((t, idx) => ({
      id: t.id,
      name: t.name,
      role: t.role,
      subtitle: t.subtitle || null,
      quote: t.quote,
      image_url: t.image,
      order_index: idx
    }))
  );

  // 9. Collaborators
  await runUpsert(
    'collaborators',
    siteMod.DEFAULT_COLLABORATORS.map((c, idx) => ({
      id: c.id,
      name: c.name,
      detail: c.detail,
      logo_url: c.logo,
      logo_size: c.logoSize,
      order_index: idx
    }))
  );

  // 10. Avenue Overrides
  await runUpsert(
    'avenue_overrides',
    impactMod.AVENUE_DETAILS.map((av) => ({
      slug: av.slug,
      tagline: av.tagline,
      description: av.description,
      long_description: av.longDescription || null,
      hero_image_url: av.heroInkImage,
      completed_projects: av.completedProjects,
      volunteers: av.volunteers || 0,
      hours: av.hours || 0,
      updated_at: new Date().toISOString()
    })),
    'slug'
  );

  // 11. Site Settings
  const defaults = siteMod.DEFAULT_SITE_SETTINGS;
  await runUpsert(
    'site_settings',
    [
      {
        key: 'club_contact',
        value: {
          clubEmail: defaults.clubEmail,
          clubPhone: defaults.clubPhone,
          clubAddress: defaults.clubAddress,
          mapsUrl: defaults.mapsUrl,
          tenureLabel: defaults.tenureLabel,
          socials: defaults.socials
        },
        updated_at: new Date().toISOString()
      },
      {
        key: 'impact_stats',
        value: {
          homepageStats: defaults.homepageStats,
          projectsHeroMetrics: defaults.projectsHeroMetrics
        },
        updated_at: new Date().toISOString()
      }
    ],
    'key'
  );

  return reports;
}

export async function exportFullSiteBackup(): Promise<Record<string, unknown>> {
  const [blogMod, impactMod, galleryMod, leaderMod, siteMod] = await Promise.all([
    import('./blogData'),
    import('./impactData'),
    import('./galleryData'),
    import('./leadershipData'),
    import('./siteContentData')
  ]);

  return {
    exportedAt: new Date().toISOString(),
    articles: blogMod.getArticles(true),
    projects: impactMod.getProjects(true),
    galleryAlbums: galleryMod.getGalleryAlbums(true),
    galleryPhotos: galleryMod.getGalleryPhotos(true),
    galleryVideos: galleryMod.getGalleryVideos(),
    leadership: leaderMod.getLeadershipMembers(),
    events: siteMod.getEvents(),
    testimonials: siteMod.getTestimonials(),
    collaborators: siteMod.getCollaborators(),
    avenueOverrides: siteMod.getAvenueOverrides(),
    siteSettings: siteMod.getSiteSettings(),
    subscribers: siteMod.getLocalSubscribers(),
    inquiries: siteMod.getLocalInquiries()
  };
}
