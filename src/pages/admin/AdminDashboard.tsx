import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Database,
  ExternalLink,
  FolderHeart,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import {
  type Article,
  deleteArticleFromSupabase,
  fetchArticlesFromSupabase,
  getArticles,
  setCachedSupabaseArticles,
  toggleArticleVisibilityInSupabase,
  upsertArticleToSupabase
} from '../../lib/blogData';
import {
  type GalleryAlbum,
  type GalleryPhoto,
  type GalleryVideo,
  deleteGalleryAlbumFromSupabase,
  deleteGalleryPhotoFromSupabase,
  deleteGalleryVideoFromSupabase,
  fetchGalleryAlbumsFromSupabase,
  fetchGalleryPhotosFromSupabase,
  fetchGalleryVideosFromSupabase,
  getGalleryAlbums,
  getGalleryPhotos,
  getGalleryVideos,
  setLocalGalleryAlbums,
  setLocalGalleryPhotos,
  setLocalGalleryVideos,
  upsertGalleryAlbumToSupabase,
  upsertGalleryPhotosToSupabase,
  upsertGalleryVideoToSupabase
} from '../../lib/galleryData';
import {
  type ProjectCatalogItem,
  deleteProjectFromSupabase,
  fetchProjectsFromSupabase,
  getProjects,
  setCachedSupabaseProjects,
  toggleProjectVisibilityInSupabase,
  upsertProjectToSupabase
} from '../../lib/impactData';
import {
  type LeadershipMember,
  deleteLeadershipMemberFromSupabase,
  fetchLeadershipFromSupabase,
  getLeadershipMembers,
  syncLeadershipOrderToSupabase,
  upsertLeadershipMemberToSupabase
} from '../../lib/leadershipData';
import { type EventItem } from '../../lib/data';
import {
  type AvenueOverride,
  type CollaboratorItem,
  type ContactInquiry,
  type NewsletterSubscriber,
  type SiteSettings,
  type TestimonialItem,
  deleteCollaboratorFromSupabase,
  deleteContactMessageFromSupabase,
  deleteEventFromSupabase,
  deleteSubscriberFromSupabase,
  deleteTestimonialFromSupabase,
  fetchAvenueOverridesFromSupabase,
  fetchCollaboratorsFromSupabase,
  fetchContactMessagesFromSupabase,
  fetchEventsFromSupabase,
  fetchSiteSettingsFromSupabase,
  fetchSubscribersFromSupabase,
  fetchTestimonialsFromSupabase,
  getAvenueOverrides,
  getCollaborators,
  getEvents,
  getLocalInquiries,
  getLocalSubscribers,
  getSiteSettings,
  getTestimonials,
  setLocalAvenueOverrides,
  setLocalCollaborators,
  setLocalEvents,
  setLocalInquiries,
  setLocalSiteSettings,
  setLocalSubscribers,
  setLocalTestimonials,
  toggleContactMessageRead,
  upsertAvenueOverrideToSupabase,
  upsertCollaboratorToSupabase,
  upsertEventToSupabase,
  upsertSiteSettingToSupabase,
  upsertTestimonialToSupabase
} from '../../lib/siteContentData';
import { isSupabaseConfigured, signOutAdmin } from '../../lib/supabase';
import { BlogEditorPanel, type AuthorOption } from '../../components/admin/BlogEditorPanel';
import { AdminToast, type ToastMessage } from '../../components/admin/AdminUI';
import { OverviewTab, type AdminTabId } from '../../components/admin/tabs/OverviewTab';
import { BlogsTab } from '../../components/admin/tabs/BlogsTab';
import { ProjectsTab } from '../../components/admin/tabs/ProjectsTab';
import { GalleryManagerTab } from '../../components/admin/tabs/GalleryManagerTab';
import { LeadershipTab } from '../../components/admin/tabs/LeadershipTab';
import { EventsTab } from '../../components/admin/tabs/EventsTab';
import { HomepageContentTab } from '../../components/admin/tabs/HomepageContentTab';
import { AudienceTab } from '../../components/admin/tabs/AudienceTab';
import { SettingsBackendTab } from '../../components/admin/tabs/SettingsBackendTab';

const NAV_ITEMS: {
  id: AdminTabId;
  label: string;
  group: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
  { id: 'blogs', label: 'Blog & Gazette', group: 'Content', icon: BookOpen },
  { id: 'projects', label: 'Projects', group: 'Content', icon: FolderHeart },
  { id: 'gallery', label: 'Gallery & Media', group: 'Content', icon: ImageIcon },
  { id: 'leadership', label: 'Leadership', group: 'Club', icon: Users },
  { id: 'events', label: 'Upcoming Events', group: 'Club', icon: CalendarDays },
  { id: 'home', label: 'Home & Avenues', group: 'Club', icon: Sparkles },
  { id: 'audience', label: 'Audience & Inbox', group: 'Community', icon: Inbox },
  { id: 'settings', label: 'Site & Backend', group: 'System', icon: Settings }
];

export function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // ── Core Domain State ──
  const [articles, setArticles] = useState<Article[]>(() => getArticles(true));
  const [projects, setProjects] = useState<ProjectCatalogItem[]>(() => getProjects(true));
  const [albums, setAlbums] = useState<GalleryAlbum[]>(() => getGalleryAlbums(true));
  const [photos, setPhotos] = useState<GalleryPhoto[]>(() => getGalleryPhotos(true));
  const [videos, setVideos] = useState<GalleryVideo[]>(() => getGalleryVideos());
  const [leadership, setLeadership] = useState<LeadershipMember[]>(() => getLeadershipMembers());
  const [events, setEvents] = useState<EventItem[]>(() => getEvents());
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(() => getTestimonials());
  const [collaborators, setCollaborators] = useState<CollaboratorItem[]>(() => getCollaborators());
  const [avenueOverrides, setAvenueOverrides] = useState<Record<string, AvenueOverride>>(() =>
    getAvenueOverrides()
  );
  const [settings, setSettings] = useState<SiteSettings>(() => getSiteSettings());
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>(() => getLocalSubscribers());
  const [inquiries, setInquiries] = useState<ContactInquiry[]>(() => getLocalInquiries());

  // ── Blog Editor Studio Modal ──
  const [isBlogEditorOpen, setIsBlogEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  // Persist localStorage & broadcast live events on mutations
  useEffect(() => {
    localStorage.setItem('rotaract_admin_articles', JSON.stringify(articles));
    window.dispatchEvent(new Event('rotaract_articles_updated'));
  }, [articles]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_projects', JSON.stringify(projects));
    window.dispatchEvent(new Event('rotaract_projects_updated'));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_leadership', JSON.stringify(leadership));
    window.dispatchEvent(new Event('rotaract_leadership_updated'));
  }, [leadership]);

  // Hydrate all 13 tables from Supabase
  const refreshAll = useCallback(async () => {
    if (!isSupabaseConfigured) {
      notify('info', 'Local Demo Mode active — showing browser-cached data.');
      return;
    }
    setSyncing(true);
    try {
      const [
        artRows,
        projRows,
        albRows,
        phoRows,
        vidRows,
        leadRows,
        evRows,
        testRows,
        colRows,
        avRows,
        setRow,
        subRows,
        inqRows
      ] = await Promise.all([
        fetchArticlesFromSupabase(),
        fetchProjectsFromSupabase(),
        fetchGalleryAlbumsFromSupabase(),
        fetchGalleryPhotosFromSupabase(),
        fetchGalleryVideosFromSupabase(),
        fetchLeadershipFromSupabase(),
        fetchEventsFromSupabase(),
        fetchTestimonialsFromSupabase(),
        fetchCollaboratorsFromSupabase(),
        fetchAvenueOverridesFromSupabase(),
        fetchSiteSettingsFromSupabase(),
        fetchSubscribersFromSupabase(),
        fetchContactMessagesFromSupabase()
      ]);

      if (artRows && artRows.length > 0) setArticles(artRows);
      if (projRows && projRows.length > 0) setProjects(projRows);
      if (albRows && albRows.length > 0) setAlbums(albRows);
      if (phoRows && phoRows.length > 0) setPhotos(phoRows);
      if (vidRows && vidRows.length > 0) setVideos(vidRows);
      if (leadRows && leadRows.length > 0) setLeadership(leadRows);
      if (evRows && evRows.length > 0) setEvents(evRows);
      if (testRows && testRows.length > 0) setTestimonials(testRows);
      if (colRows && colRows.length > 0) setCollaborators(colRows);
      if (avRows) setAvenueOverrides(avRows);
      if (setRow) setSettings(setRow);
      if (subRows) setSubscribers(subRows);
      if (inqRows) setInquiries(inqRows);
    } finally {
      setSyncing(false);
    }
  }, [notify]);

  useEffect(() => {
    if (isSupabaseConfigured) {
      void refreshAll();
    }
  }, [refreshAll]);

  const handleSignOut = async () => {
    await signOutAdmin();
    navigate('/admin/login');
  };

  // Author dropdown options for BlogEditorPanel
  const authorOptions: AuthorOption[] = useMemo(() => {
    const map = new Map<string, AuthorOption>();
    leadership.forEach((m) => {
      map.set(m.name.toLowerCase(), {
        name: m.name,
        role: m.avenue ? `${m.role} · ${m.avenue}` : m.role,
        avatar: m.image,
        bio: m.bio
      });
    });
    articles.forEach((a) => {
      const key = a.authorDetails.name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: a.authorDetails.name,
          role: a.authorDetails.role,
          avatar: a.authorDetails.avatar,
          bio: a.authorDetails.bio
        });
      }
    });
    return Array.from(map.values());
  }, [leadership, articles]);

  /* ── BLOG HANDLERS ── */
  const handleSaveArticle = async (saved: Article) => {
    const next = [saved, ...articles.filter((a) => a.id !== saved.id)];
    setArticles(next);
    setCachedSupabaseArticles(next);
    setIsBlogEditorOpen(false);
    setEditingArticle(null);
    const res = await upsertArticleToSupabase(saved);
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved "${saved.title}".` : `DB error: ${res.error}`);
  };

  const handleToggleArticleVis = async (id: string) => {
    const target = articles.find((a) => a.id === id);
    if (!target) return;
    const nextVis: 'public' | 'private' = target.visibility === 'private' ? 'public' : 'private';
    const next = articles.map((a) => (a.id === id ? { ...a, visibility: nextVis } : a));
    setArticles(next);
    setCachedSupabaseArticles(next);
    const res = await toggleArticleVisibilityInSupabase(id, nextVis);
    notify(
      res.ok ? 'success' : 'error',
      res.ok ? `Story set to ${nextVis}.` : `DB error: ${res.error}`
    );
  };

  const handlePromoteArticleFrontPage = async (id: string) => {
    const target = articles.find((a) => a.id === id);
    if (!target) return;
    const maxPopular = Math.max(0, ...articles.map((a) => a.popular || 0));
    const updated: Article = {
      ...target,
      popular: maxPopular + 25,
      visibility: 'public'
    };
    const next = articles.map((a) => (a.id === id ? updated : a));
    setArticles(next);
    setCachedSupabaseArticles(next);
    const res = await upsertArticleToSupabase(updated);
    notify(
      res.ok ? 'success' : 'error',
      res.ok
        ? `Promoted "${updated.title}" to Front-Page Lead (#1).`
        : `DB error: ${res.error}`
    );
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Delete this story permanently?')) return;
    const next = articles.filter((a) => a.id !== id);
    setArticles(next);
    setCachedSupabaseArticles(next);
    const res = await deleteArticleFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Story deleted.' : `DB error: ${res.error}`);
  };

  /* ── PROJECT HANDLERS ── */
  const handleSaveProject = async (saved: ProjectCatalogItem, isNew: boolean) => {
    const next = isNew
      ? [saved, ...projects]
      : projects.map((p) => (p.id === saved.id ? saved : p));
    setProjects(next);
    setCachedSupabaseProjects(next);
    const res = await upsertProjectToSupabase(saved);
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved "${saved.title}".` : `DB error: ${res.error}`);
  };

  const handleToggleProjectVis = async (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const nextVis: 'public' | 'private' = target.visibility === 'private' ? 'public' : 'private';
    const next = projects.map((p) => (p.id === id ? { ...p, visibility: nextVis } : p));
    setProjects(next);
    setCachedSupabaseProjects(next);
    const res = await toggleProjectVisibilityInSupabase(id, nextVis);
    notify(
      res.ok ? 'success' : 'error',
      res.ok ? `Project set to ${nextVis}.` : `DB error: ${res.error}`
    );
  };

  const handleToggleProjectFeatured = async (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const updated = { ...target, featured: !target.featured };
    const next = projects.map((p) => (p.id === id ? updated : p));
    setProjects(next);
    setCachedSupabaseProjects(next);
    const res = await upsertProjectToSupabase(updated);
    notify(
      res.ok ? 'success' : 'error',
      res.ok
        ? updated.featured
          ? `"${updated.title}" featured on Homepage.`
          : `"${updated.title}" removed from Homepage featured.`
        : `DB error: ${res.error}`
    );
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm('Delete this project permanently?')) return;
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    setCachedSupabaseProjects(next);
    const res = await deleteProjectFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Project deleted.' : `DB error: ${res.error}`);
  };

  /* ── GALLERY HANDLERS ── */
  const handleSaveAlbum = async (album: GalleryAlbum, isNew: boolean, oldTitle?: string) => {
    if (!isNew && oldTitle && oldTitle !== album.title) {
      const updatedPhotos = photos.map((p) =>
        p.album === oldTitle ? { ...p, album: album.title } : p
      );
      setPhotos(updatedPhotos);
      setLocalGalleryPhotos(updatedPhotos);
      void upsertGalleryPhotosToSupabase(updatedPhotos.filter((p) => p.album === album.title));
    }
    const nextAlbums = isNew
      ? [album, ...albums]
      : albums.map((a) => (a.id === album.id ? album : a));
    setAlbums(nextAlbums);
    setLocalGalleryAlbums(nextAlbums);

    if (album.linkedProjectId) {
      const nextProj = projects.map((p) =>
        p.id === album.linkedProjectId ? { ...p, galleryAlbumId: album.id } : p
      );
      setProjects(nextProj);
      setCachedSupabaseProjects(nextProj);
      const linked = nextProj.find((p) => p.id === album.linkedProjectId);
      if (linked) void upsertProjectToSupabase(linked);
    }

    const res = await upsertGalleryAlbumToSupabase(album, isNew ? 0 : albums.findIndex((a) => a.id === album.id));
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved album "${album.title}".` : `DB error: ${res.error}`);
  };

  const handleToggleAlbumVis = async (id: string) => {
    const target = albums.find((a) => a.id === id);
    if (!target) return;
    const updated: GalleryAlbum = {
      ...target,
      visibility: target.visibility === 'private' ? 'public' : 'private'
    };
    const next = albums.map((a) => (a.id === id ? updated : a));
    setAlbums(next);
    setLocalGalleryAlbums(next);
    const res = await upsertGalleryAlbumToSupabase(updated, albums.findIndex((a) => a.id === id));
    notify(res.ok ? 'success' : 'error', res.ok ? `Album set to ${updated.visibility}.` : `DB error: ${res.error}`);
  };

  const handleDeleteAlbum = async (album: GalleryAlbum) => {
    if (!confirm(`Delete album "${album.title}"? (Photos stay in vault.)`)) return;
    const next = albums.filter((a) => a.id !== album.id);
    setAlbums(next);
    setLocalGalleryAlbums(next);
    const res = await deleteGalleryAlbumFromSupabase(album.id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Album deleted.' : `DB error: ${res.error}`);
  };

  const handleAddPhotos = async (newPhotos: GalleryPhoto[]) => {
    const nextPhotos = [...newPhotos, ...photos];
    setPhotos(nextPhotos);
    setLocalGalleryPhotos(nextPhotos);

    const targetAlbumTitle = newPhotos[0]?.album;
    const nextAlbums = albums.map((a) =>
      a.title === targetAlbumTitle ? { ...a, photos: a.photos + newPhotos.length } : a
    );
    setAlbums(nextAlbums);
    setLocalGalleryAlbums(nextAlbums);

    const res = await upsertGalleryPhotosToSupabase(newPhotos);
    notify(
      res.ok ? 'success' : 'error',
      res.ok ? `Added ${newPhotos.length} photo(s) to gallery.` : `DB error: ${res.error}`
    );
  };

  const handleUpdatePhoto = async (photo: GalleryPhoto) => {
    const next = photos.map((p) => (p.id === photo.id ? photo : p));
    setPhotos(next);
    setLocalGalleryPhotos(next);
    const res = await upsertGalleryPhotosToSupabase([photo]);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Photograph updated.' : `DB error: ${res.error}`);
  };

  const handleDeletePhoto = async (id: string) => {
    if (!confirm('Remove this photograph from the gallery?')) return;
    const next = photos.filter((p) => p.id !== id);
    setPhotos(next);
    setLocalGalleryPhotos(next);
    const res = await deleteGalleryPhotoFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Photograph removed.' : `DB error: ${res.error}`);
  };

  const handleSaveVideo = async (video: GalleryVideo, isNew: boolean) => {
    const next = isNew
      ? [video, ...videos]
      : videos.map((v) => (v.id === video.id ? video : v));
    setVideos(next);
    setLocalGalleryVideos(next);
    const res = await upsertGalleryVideoToSupabase(video, isNew ? 0 : videos.findIndex((v) => v.id === video.id));
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved video "${video.title}".` : `DB error: ${res.error}`);
  };

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Delete this video highlight?')) return;
    const next = videos.filter((v) => v.id !== id);
    setVideos(next);
    setLocalGalleryVideos(next);
    const res = await deleteGalleryVideoFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Video removed.' : `DB error: ${res.error}`);
  };

  /* ── LEADERSHIP HANDLERS ── */
  const handleSaveLeader = async (member: LeadershipMember, editIdx: number | null) => {
    const next =
      editIdx !== null
        ? leadership.map((m, i) => (i === editIdx ? member : m))
        : [member, ...leadership];
    setLeadership(next);
    const res = await upsertLeadershipMemberToSupabase(member, editIdx !== null ? editIdx : 0);
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved ${member.name}.` : `DB error: ${res.error}`);
  };

  const handleMoveLeader = async (idx: number, direction: -1 | 1) => {
    const current = leadership[idx];
    if (!current) return;
    const committeeIndices = leadership
      .map((m, i) => ({ m, i }))
      .filter(({ m }) => (m.committee === 'directors') === (current.committee === 'directors'))
      .map(({ i }) => i);
    const pos = committeeIndices.indexOf(idx);
    const swapPos = pos + direction;
    if (pos < 0 || swapPos < 0 || swapPos >= committeeIndices.length) return;
    const swapIdx = committeeIndices[swapPos];
    const next = [...leadership];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setLeadership(next);
    const res = await syncLeadershipOrderToSupabase(next);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Order updated.' : `DB error: ${res.error}`);
  };

  const handleDeleteLeader = async (idx: number) => {
    if (!confirm('Remove this board member?')) return;
    const target = leadership[idx];
    setLeadership((prev) => prev.filter((_, i) => i !== idx));
    const res = target?.id
      ? await deleteLeadershipMemberFromSupabase(target.id)
      : { ok: true };
    notify(res.ok ? 'success' : 'error', res.ok ? 'Member removed.' : `DB error: ${res.error}`);
  };

  /* ── EVENT HANDLERS ── */
  const handleSaveEvent = async (ev: EventItem, isNew: boolean) => {
    const next = isNew ? [ev, ...events] : events.map((e) => (e.id === ev.id ? ev : e));
    setEvents(next);
    setLocalEvents(next);
    const res = await upsertEventToSupabase(ev, isNew ? 0 : events.findIndex((e) => e.id === ev.id));
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved event "${ev.title}".` : `DB error: ${res.error}`);
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm('Delete this upcoming event?')) return;
    const next = events.filter((e) => e.id !== id);
    setEvents(next);
    setLocalEvents(next);
    const res = await deleteEventFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Event deleted.' : `DB error: ${res.error}`);
  };

  /* ── HOME / AVENUES / SETTINGS HANDLERS ── */
  const handleSaveStats = async (next: SiteSettings) => {
    setSettings(next);
    setLocalSiteSettings(next);
    const res = await upsertSiteSettingToSupabase('impact_stats', {
      homepageStats: next.homepageStats,
      projectsHeroMetrics: next.projectsHeroMetrics
    });
    notify(res.ok ? 'success' : 'error', res.ok ? 'Impact counters updated.' : `DB error: ${res.error}`);
  };

  const handleSaveContact = async (next: SiteSettings) => {
    setSettings(next);
    setLocalSiteSettings(next);
    const res = await upsertSiteSettingToSupabase('club_contact', {
      clubEmail: next.clubEmail,
      clubPhone: next.clubPhone,
      clubAddress: next.clubAddress,
      mapsUrl: next.mapsUrl,
      tenureLabel: next.tenureLabel,
      socials: next.socials
    });
    notify(res.ok ? 'success' : 'error', res.ok ? 'Contact & social links saved.' : `DB error: ${res.error}`);
  };

  const handleSaveTestimonial = async (item: TestimonialItem, isNew: boolean) => {
    const next = isNew
      ? [...testimonials, item]
      : testimonials.map((t) => (t.id === item.id ? item : t));
    setTestimonials(next);
    setLocalTestimonials(next);
    const res = await upsertTestimonialToSupabase(item, item.orderIndex ?? next.length - 1);
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved quote by ${item.name}.` : `DB error: ${res.error}`);
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm('Remove this quote?')) return;
    const next = testimonials.filter((t) => t.id !== id);
    setTestimonials(next);
    setLocalTestimonials(next);
    const res = await deleteTestimonialFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Quote removed.' : `DB error: ${res.error}`);
  };

  const handleSaveCollaborator = async (item: CollaboratorItem, isNew: boolean) => {
    const next = isNew
      ? [...collaborators, item]
      : collaborators.map((c) => (c.id === item.id ? item : c));
    setCollaborators(next);
    setLocalCollaborators(next);
    const res = await upsertCollaboratorToSupabase(item, item.orderIndex ?? next.length - 1);
    notify(res.ok ? 'success' : 'error', res.ok ? `Saved partner "${item.name}".` : `DB error: ${res.error}`);
  };

  const handleDeleteCollaborator = async (id: string) => {
    if (!confirm('Remove this collaborator?')) return;
    const next = collaborators.filter((c) => c.id !== id);
    setCollaborators(next);
    setLocalCollaborators(next);
    const res = await deleteCollaboratorFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Partner removed.' : `DB error: ${res.error}`);
  };

  const handleSaveAvenue = async (ov: AvenueOverride) => {
    const next = { ...avenueOverrides, [ov.slug]: ov };
    setAvenueOverrides(next);
    setLocalAvenueOverrides(next);
    const res = await upsertAvenueOverrideToSupabase(ov);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Avenue updated.' : `DB error: ${res.error}`);
  };

  /* ── AUDIENCE HANDLERS ── */
  const handleDeleteSubscriber = async (id: string) => {
    if (!confirm('Remove this subscriber?')) return;
    const next = subscribers.filter((s) => s.id !== id);
    setSubscribers(next);
    setLocalSubscribers(next);
    const res = await deleteSubscriberFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Subscriber removed.' : `DB error: ${res.error}`);
  };

  const handleToggleInquiryRead = async (id: string, nextRead: boolean) => {
    const next = inquiries.map((m) => (m.id === id ? { ...m, isRead: nextRead } : m));
    setInquiries(next);
    setLocalInquiries(next);
    const res = await toggleContactMessageRead(id, nextRead);
    if (!res.ok) notify('error', `DB error: ${res.error}`);
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!confirm('Delete this inquiry?')) return;
    const next = inquiries.filter((m) => m.id !== id);
    setInquiries(next);
    setLocalInquiries(next);
    const res = await deleteContactMessageFromSupabase(id);
    notify(res.ok ? 'success' : 'error', res.ok ? 'Inquiry deleted.' : `DB error: ${res.error}`);
  };

  const unreadInquiries = inquiries.filter((m) => !m.isRead).length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <Link to="/" className="flex items-center gap-3 px-1">
          <img
            src="/Logo-White-1.png"
            alt="Rotaract UCSC"
            className="h-9 w-auto object-contain brightness-0 invert"
          />
          <div>
            <p className="font-cormorant text-sm font-semibold uppercase tracking-[0.14em] text-white">
              RAC UCSC
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C5A047]">
              Admin CMS
            </p>
          </div>
        </Link>

        <nav className="mt-7 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-[#C5A047] font-semibold text-black'
                    : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </span>
                {id === 'audience' && unreadInquiries > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      active ? 'bg-black text-[#E4CC7F]' : 'bg-[#C5A047] text-black'
                    }`}
                  >
                    {unreadInquiries}
                  </span>
                ) : active ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 pt-4">
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-[10px] uppercase tracking-wider ${
            isSupabaseConfigured
              ? 'bg-emerald-500/10 text-emerald-300'
              : 'bg-amber-500/10 text-amber-300'
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          <span>{isSupabaseConfigured ? 'Cloud Live' : 'Local Demo'}</span>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-white/60 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#080506] text-white selection:bg-[#C5A047] selection:text-black">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-[#0E0A10] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-white/10 bg-[#0E0A10]">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-white/60 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#080506]/90 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-white/10 p-2 text-white/75 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#C5A047]">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white/75 transition hover:border-[#C5A047]/50 hover:text-[#E4CC7F]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5A047]/35 bg-[#C5A047]/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">
          {activeTab === 'overview' && (
            <OverviewTab
              counts={{
                articles: articles.length,
                projects: projects.length,
                albums: albums.length,
                photos: photos.length,
                videos: videos.length,
                leaders: leadership.length,
                events: events.length,
                subscribers: subscribers.length,
                unreadInquiries,
                testimonials: testimonials.length,
                collaborators: collaborators.length
              }}
              onNavigate={setActiveTab}
              onNewArticle={() => {
                setEditingArticle(null);
                setIsBlogEditorOpen(true);
              }}
            />
          )}

          {activeTab === 'blogs' && (
            <BlogsTab
              articles={articles}
              onNew={() => {
                setEditingArticle(null);
                setIsBlogEditorOpen(true);
              }}
              onEdit={(a) => {
                setEditingArticle(a);
                setIsBlogEditorOpen(true);
              }}
              onToggleVisibility={(id) => void handleToggleArticleVis(id)}
              onPromoteFrontPage={(id) => void handlePromoteArticleFrontPage(id)}
              onDelete={(id) => void handleDeleteArticle(id)}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsTab
              projects={projects}
              albums={albums}
              onSave={handleSaveProject}
              onToggleVisibility={(id) => void handleToggleProjectVis(id)}
              onToggleFeatured={(id) => void handleToggleProjectFeatured(id)}
              onDelete={(id) => void handleDeleteProject(id)}
            />
          )}

          {activeTab === 'gallery' && (
            <GalleryManagerTab
              albums={albums}
              photos={photos}
              videos={videos}
              projects={projects}
              onSaveAlbum={handleSaveAlbum}
              onToggleAlbumVisibility={handleToggleAlbumVis}
              onDeleteAlbum={handleDeleteAlbum}
              onAddPhotos={handleAddPhotos}
              onUpdatePhoto={handleUpdatePhoto}
              onDeletePhoto={handleDeletePhoto}
              onSaveVideo={handleSaveVideo}
              onDeleteVideo={handleDeleteVideo}
            />
          )}

          {activeTab === 'leadership' && (
            <LeadershipTab
              leadership={leadership}
              onSave={handleSaveLeader}
              onMove={handleMoveLeader}
              onDelete={handleDeleteLeader}
            />
          )}

          {activeTab === 'events' && (
            <EventsTab
              events={events}
              onSave={handleSaveEvent}
              onDelete={handleDeleteEvent}
            />
          )}

          {activeTab === 'home' && (
            <HomepageContentTab
              settings={settings}
              testimonials={testimonials}
              collaborators={collaborators}
              avenueOverrides={avenueOverrides}
              onSaveStats={handleSaveStats}
              onSaveTestimonial={handleSaveTestimonial}
              onDeleteTestimonial={handleDeleteTestimonial}
              onSaveCollaborator={handleSaveCollaborator}
              onDeleteCollaborator={handleDeleteCollaborator}
              onSaveAvenue={handleSaveAvenue}
            />
          )}

          {activeTab === 'audience' && (
            <AudienceTab
              subscribers={subscribers}
              inquiries={inquiries}
              onDeleteSubscriber={handleDeleteSubscriber}
              onToggleInquiryRead={handleToggleInquiryRead}
              onDeleteInquiry={handleDeleteInquiry}
              onNotify={notify}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsBackendTab
              settings={settings}
              onSaveContact={handleSaveContact}
              onRefreshAll={refreshAll}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Blog Editor Studio Overlay */}
      {isBlogEditorOpen && (
        <BlogEditorPanel
          initialArticle={editingArticle}
          authors={authorOptions}
          allArticles={articles}
          onSave={(saved) => void handleSaveArticle(saved)}
          onClose={() => {
            setIsBlogEditorOpen(false);
            setEditingArticle(null);
          }}
        />
      )}

      {/* Global Notification Toast */}
      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
