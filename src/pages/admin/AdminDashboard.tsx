import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Database,
  ExternalLink,
  Eye,
  FolderHeart,
  Globe,
  Heart,
  Image as ImageIcon,
  LayoutDashboard,
  Linkedin,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  X
} from 'lucide-react';
import {
  Article,
  fetchArticlesFromSupabase,
  getArticles,
  setCachedSupabaseArticles
} from '../../lib/blogData';
import { BlogEditorPanel, AuthorOption } from '../../components/admin/BlogEditorPanel';
import {
  ProjectCatalogItem,
  fetchProjectsFromSupabase,
  getProjects,
  setCachedSupabaseProjects
} from '../../lib/impactData';
import {
  LeadershipMember,
  fetchLeadershipFromSupabase,
  getLeadershipMembers
} from '../../lib/leadershipData';
import {
  GALLERY_ALBUMS,
  GALLERY_PHOTOS,
  GalleryAlbum,
  GalleryPhoto
} from '../../lib/galleryData';
import { EVENTS, EventItem } from '../../lib/data';
import { isSupabaseConfigured, supabase, uploadImage } from '../../lib/supabase';

type AdminTab =
  | 'overview'
  | 'blogs'
  | 'projects'
  | 'gallery'
  | 'leadership'
  | 'events'
  | 'inquiries'
  | 'settings';

const AVENUES_LIST = [
  'Club Service',
  'Community Service',
  'Professional Development',
  'International Service',
  'Finance',
  'Public Relations',
  'Sports & Recreational Activities',
  'Digital Services'
];

export function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('blogs');

  // ── 1. ARTICLES STATE ────────────────────────────────────────────
  const [articles, setArticles] = useState<Article[]>(() => getArticles(true));

  useEffect(() => {
    localStorage.setItem('rotaract_admin_articles', JSON.stringify(articles));
    window.dispatchEvent(new Event('rotaract_articles_updated'));
  }, [articles]);

  // Hydrate articles & projects from Supabase on mount when configured
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    void fetchArticlesFromSupabase().then((rows) => {
      if (active && rows !== null && rows.length > 0) {
        setArticles(rows);
      }
    });

    void fetchProjectsFromSupabase().then((rows) => {
      if (active && rows !== null && rows.length > 0) {
        setProjects(rows);
      }
    });

    void fetchLeadershipFromSupabase().then((rows) => {
      if (active && rows !== null && rows.length > 0) {
        setLeadership(rows);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // ── 2. PROJECTS STATE ────────────────────────────────────────────
  const [projects, setProjects] = useState<ProjectCatalogItem[]>(() => getProjects(true));

  useEffect(() => {
    localStorage.setItem('rotaract_admin_projects', JSON.stringify(projects));
    window.dispatchEvent(new Event('rotaract_projects_updated'));
  }, [projects]);

  // ── 3. GALLERY ALBUMS & PHOTOS STATE ─────────────────────────────
  const [albums, setAlbums] = useState<GalleryAlbum[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_gallery_albums');
    return saved ? JSON.parse(saved) : GALLERY_ALBUMS;
  });

  const [gallery, setGallery] = useState<GalleryPhoto[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_gallery');
    return saved ? JSON.parse(saved) : GALLERY_PHOTOS;
  });

  useEffect(() => {
    localStorage.setItem('rotaract_admin_gallery_albums', JSON.stringify(albums));
    window.dispatchEvent(new Event('rotaract_gallery_updated'));
  }, [albums]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_gallery', JSON.stringify(gallery));
    window.dispatchEvent(new Event('rotaract_gallery_updated'));
  }, [gallery]);

  // ── 4. LEADERSHIP STATE ──────────────────────────────────────────
  const [leadership, setLeadership] = useState<LeadershipMember[]>(() => getLeadershipMembers());

  useEffect(() => {
    localStorage.setItem('rotaract_admin_leadership', JSON.stringify(leadership));
    window.dispatchEvent(new Event('rotaract_leadership_updated'));
  }, [leadership]);

  // ── 5. EVENTS TIMELINE STATE ─────────────────────────────────────
  const [events, setEvents] = useState<EventItem[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_events');
    return saved ? JSON.parse(saved) : EVENTS;
  });

  useEffect(() => {
    localStorage.setItem('rotaract_admin_events', JSON.stringify(events));
    window.dispatchEvent(new Event('rotaract_events_updated'));
  }, [events]);

  // Sign out
  const handleSignOut = () => {
    localStorage.removeItem('rotaract_admin_session');
    navigate('/admin/login');
  };

  // ─────────────────────────────────────────────────────────────────
  // BLOG EDITOR STUDIO
  // ─────────────────────────────────────────────────────────────────
  const [isBlogEditorOpen, setIsBlogEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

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

  const openNewArticle = () => {
    setEditingArticle(null);
    setIsBlogEditorOpen(true);
  };

  const openEditArticle = (item: Article) => {
    setEditingArticle(item);
    setIsBlogEditorOpen(true);
  };

  const handleSaveArticle = async (savedArticle: Article) => {
    const nextList = [savedArticle, ...articles.filter((a) => a.id !== savedArticle.id)];
    setArticles(nextList);
    setCachedSupabaseArticles(nextList);
    setIsBlogEditorOpen(false);
    setEditingArticle(null);

    if (isSupabaseConfigured) {
      const fallbackSections =
        savedArticle.sections && savedArticle.sections.length > 0
          ? savedArticle.sections
          : savedArticle.body
            ? [{ paragraphs: savedArticle.content }]
            : [];
      const legacyPayload = {
        id: savedArticle.id,
        title: savedArticle.title,
        subtitle: savedArticle.subtitle || null,
        category: savedArticle.category,
        tags: savedArticle.tags,
        reading_time: savedArticle.readingTime,
        excerpt: savedArticle.excerpt,
        author_name: savedArticle.authorDetails.name,
        author_role: savedArticle.authorDetails.role,
        author_avatar: savedArticle.authorDetails.avatar,
        author_bio: savedArticle.authorDetails.bio || null,
        published_date: savedArticle.date,
        year: savedArticle.year,
        image_url: savedArticle.image,
        image_caption: savedArticle.imageCaption || null,
        popular_views: savedArticle.popular,
        likes: savedArticle.likes,
        status: savedArticle.visibility === 'private' ? 'private' : 'published',
        sections: fallbackSections
      };

      const { error } = await supabase.from('articles').upsert({
        ...legacyPayload,
        body: savedArticle.body || null,
        visibility: savedArticle.visibility || 'public',
        saves: savedArticle.saves ?? 0
      });

      if (error) {
        const { error: retryError } = await supabase.from('articles').upsert(legacyPayload);
        if (retryError) {
          console.error('Supabase article save failed:', retryError.message);
        }
      }
    }
  };

  const toggleArticleVisibility = async (id: string) => {
    const target = articles.find((a) => a.id === id);
    if (!target) return;
    const nextVisibility: 'public' | 'private' =
      target.visibility === 'private' ? 'public' : 'private';
    const nextStatus = nextVisibility === 'private' ? 'private' : 'published';

    const nextList = articles.map((a) =>
      a.id === id ? { ...a, visibility: nextVisibility } : a
    );
    setArticles(nextList);
    setCachedSupabaseArticles(nextList);

    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from('articles')
        .update({
          visibility: nextVisibility,
          status: nextStatus
        })
        .eq('id', id);

      if (error) {
        const { error: retryError } = await supabase
          .from('articles')
          .update({ status: nextStatus })
          .eq('id', id);
        if (retryError) {
          console.error('Supabase article visibility update failed:', retryError.message);
        }
      }
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (confirm('Are you sure you want to delete this article?')) {
      const nextList = articles.filter((a) => a.id !== id);
      setArticles(nextList);
      setCachedSupabaseArticles(nextList);
      if (isSupabaseConfigured) {
        await supabase.from('articles').delete().eq('id', id);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────
  // PROJECTS MODAL (CREATE + FULL EDIT + IMAGE UPLOAD + VISIBILITY)
  // ─────────────────────────────────────────────────────────────────
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [uploadingProjectImg, setUploadingProjectImg] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title: '',
    avenue: 'Club Service',
    category: 'Community Aid',
    status: 'Ongoing' as 'Ongoing' | 'Completed',
    visibility: 'public' as 'public' | 'private',
    date: 'Jun 2026',
    year: '2026',
    volunteers: '30',
    photos: '12',
    collaboration: '',
    organisingTeam: '',
    description: '',
    image: '/assets/projects/achieve-beyond.jpg',
    storyTitle: 'Purpose made tangible.',
    storyParagraphsText: '',
    objectivesText:
      'Create a welcoming, practical experience for every participant.\nBuild an outcome that can keep growing after the event ends.\nConnect members with partners who share the same purpose.',
    galleryAlbumId: ''
  });

  const openNewProject = () => {
    setEditingProjectId(null);
    setProjectForm({
      title: '',
      avenue: 'Club Service',
      category: 'Community Aid',
      status: 'Ongoing',
      visibility: 'public',
      date: 'Jun 2026',
      year: '2026',
      volunteers: '30',
      photos: '12',
      collaboration: '',
      organisingTeam: '',
      description: '',
      image: '/assets/projects/achieve-beyond.jpg',
      storyTitle: 'Purpose made tangible.',
      storyParagraphsText: '',
      objectivesText:
        'Create a welcoming, practical experience for every participant.\nBuild an outcome that can keep growing after the event ends.\nConnect members with partners who share the same purpose.',
      galleryAlbumId: ''
    });
    setShowProjectModal(true);
  };

  const openEditProject = (proj: ProjectCatalogItem) => {
    setEditingProjectId(proj.id);
    setProjectForm({
      title: proj.title,
      avenue: proj.avenue,
      category: proj.category,
      status: proj.status,
      visibility: proj.visibility || 'public',
      date: proj.date,
      year: proj.year,
      volunteers: String(proj.volunteers),
      photos: String(proj.photos),
      collaboration: proj.collaboration || '',
      organisingTeam: proj.organisingTeam || `${proj.avenue} Avenue`,
      description: proj.description,
      image: proj.image,
      storyTitle: proj.storyTitle || 'Purpose made tangible.',
      storyParagraphsText:
        proj.storyParagraphs?.join('\n\n') ||
        `${proj.title} is a member-led initiative built around one clear belief: meaningful outcomes start with a community that is invited into the process.\n\nThe result is more than an event. It is a lasting connection between Rotaractors, partners and the people whose future this work supports.`,
      objectivesText:
        proj.objectives?.join('\n') ||
        'Create a welcoming, practical experience for every participant.\nBuild an outcome that can keep growing after the event ends.\nConnect members with partners who share the same purpose.',
      galleryAlbumId: proj.galleryAlbumId || ''
    });
    setShowProjectModal(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      editingProjectId ||
      projectForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `proj-${Date.now()}`;

    const existing = projects.find((p) => p.id === id);

    const updatedProj: ProjectCatalogItem = {
      id,
      title: projectForm.title.trim(),
      avenue: projectForm.avenue,
      category: projectForm.category.trim() || 'Community Aid',
      status: projectForm.status,
      visibility: projectForm.visibility,
      date: projectForm.date.trim(),
      year: projectForm.year.trim() || '2026',
      volunteers: Number(projectForm.volunteers) || 0,
      photos: Number(projectForm.photos) || 0,
      likes: existing?.likes ?? 0,
      collaboration: projectForm.collaboration.trim() || undefined,
      organisingTeam: projectForm.organisingTeam.trim() || `${projectForm.avenue} Avenue`,
      description: projectForm.description.trim(),
      image: projectForm.image.trim() || '/assets/projects/achieve-beyond.jpg',
      storyTitle: projectForm.storyTitle.trim() || 'Purpose made tangible.',
      storyParagraphs: projectForm.storyParagraphsText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
      objectives: projectForm.objectivesText
        .split('\n')
        .map((o) => o.trim())
        .filter(Boolean),
      galleryAlbumId: projectForm.galleryAlbumId || undefined
    };

    const nextList = editingProjectId
      ? projects.map((p) => (p.id === id ? updatedProj : p))
      : [updatedProj, ...projects];
    setProjects(nextList);
    setCachedSupabaseProjects(nextList);

    if (isSupabaseConfigured) {
      const legacyPayload = {
        id: updatedProj.id,
        name: updatedProj.title,
        category: updatedProj.category,
        avenue: updatedProj.avenue,
        status: updatedProj.status,
        date: updatedProj.date,
        year: updatedProj.year,
        description: updatedProj.description,
        image_url: updatedProj.image,
        volunteers: String(updatedProj.volunteers),
        photos_count: String(updatedProj.photos),
        collaboration: updatedProj.collaboration || null
      };

      const { error } = await supabase.from('projects').upsert({
        ...legacyPayload,
        visibility: updatedProj.visibility || 'public',
        likes: updatedProj.likes,
        organising_team: updatedProj.organisingTeam || null,
        story_title: updatedProj.storyTitle || null,
        story_paragraphs: updatedProj.storyParagraphs || [],
        objectives: updatedProj.objectives || [],
        gallery_album_id: updatedProj.galleryAlbumId || null
      });

      if (error) {
        const { error: retryError } = await supabase.from('projects').upsert(legacyPayload);
        if (retryError) {
          console.error('Supabase project save failed:', retryError.message);
        }
      }
    }

    setShowProjectModal(false);
  };

  const toggleProjectVisibility = async (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const nextVisibility: 'public' | 'private' =
      target.visibility === 'private' ? 'public' : 'private';

    const nextList = projects.map((p) =>
      p.id === id ? { ...p, visibility: nextVisibility } : p
    );
    setProjects(nextList);
    setCachedSupabaseProjects(nextList);

    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from('projects')
        .update({ visibility: nextVisibility })
        .eq('id', id);
      if (error) {
        console.warn(
          'Supabase project visibility update failed (run supabase-schema.sql migration to add the visibility column):',
          error.message
        );
      }
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (confirm('Delete this project from the catalog?')) {
      const nextList = projects.filter((p) => p.id !== id);
      setProjects(nextList);
      setCachedSupabaseProjects(nextList);
      if (isSupabaseConfigured) {
        await supabase.from('projects').delete().eq('id', id);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────
  // GALLERY ALBUMS & PHOTOS MANAGEMENT
  // ─────────────────────────────────────────────────────────────────
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState<string>('all');
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [uploadingAlbumCover, setUploadingAlbumCover] = useState(false);
  const [albumForm, setAlbumForm] = useState({
    title: '',
    avenue: 'Club Service',
    date: 'May 2026',
    description: '',
    image: '/assets/gallery/IMG_8170.webp',
    visibility: 'public' as 'public' | 'private',
    linkedProjectId: ''
  });

  const openNewAlbum = () => {
    setEditingAlbumId(null);
    setAlbumForm({
      title: '',
      avenue: 'Club Service',
      date: 'May 2026',
      description: '',
      image: '/assets/gallery/IMG_8170.webp',
      visibility: 'public',
      linkedProjectId: ''
    });
    setShowAlbumModal(true);
  };

  const openEditAlbum = (album: GalleryAlbum) => {
    setEditingAlbumId(album.id);
    setAlbumForm({
      title: album.title,
      avenue: album.avenue,
      date: album.date,
      description: album.description,
      image: album.image,
      visibility: album.visibility || 'public',
      linkedProjectId: album.linkedProjectId || ''
    });
    setShowAlbumModal(true);
  };

  const handleSaveAlbum = (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      editingAlbumId ||
      albumForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `album-${Date.now()}`;

    const photoCount = gallery.filter(
      (p) => p.album.toLowerCase() === albumForm.title.trim().toLowerCase()
    ).length;

    const existing = albums.find((a) => a.id === id);
    const savedAlbum: GalleryAlbum = {
      id,
      title: albumForm.title.trim(),
      avenue: albumForm.avenue,
      date: albumForm.date.trim(),
      description: albumForm.description.trim(),
      image: albumForm.image.trim() || '/assets/gallery/IMG_8170.webp',
      photos: photoCount || existing?.photos || 0,
      visibility: albumForm.visibility,
      linkedProjectId: albumForm.linkedProjectId || undefined
    };

    if (editingAlbumId) {
      // Rename album on matching photos if title changed
      if (existing && existing.title !== savedAlbum.title) {
        setGallery((prev) =>
          prev.map((p) => (p.album === existing.title ? { ...p, album: savedAlbum.title } : p))
        );
      }
      setAlbums((prev) => prev.map((a) => (a.id === id ? savedAlbum : a)));
    } else {
      setAlbums((prev) => [savedAlbum, ...prev]);
    }

    // Sync bidirectional link on Project if selected
    if (savedAlbum.linkedProjectId) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === savedAlbum.linkedProjectId ? { ...p, galleryAlbumId: savedAlbum.id } : p
        )
      );
    }

    setShowAlbumModal(false);
  };

  const toggleAlbumVisibility = (id: string) => {
    setAlbums((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, visibility: a.visibility === 'private' ? 'public' : 'private' }
          : a
      )
    );
  };

  const handleDeleteAlbum = (album: GalleryAlbum) => {
    if (confirm(`Delete album "${album.title}"? (Photos inside will remain in the vault)`)) {
      setAlbums((prev) => prev.filter((a) => a.id !== album.id));
    }
  };

  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [uploadingGalleryFiles, setUploadingGalleryFiles] = useState(false);
  const [galleryForm, setGalleryForm] = useState({
    caption: '',
    event: 'General Meeting',
    avenue: 'Club Service',
    album: albums[0]?.title || 'A New Chapter',
    project: '',
    date: 'May 2026',
    year: '2026',
    image: '/assets/gallery/1000198113.jpg.webp',
    uploadedUrls: [] as string[]
  });

  const handleGalleryMultiUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingGalleryFiles(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
          const url = await uploadImage(file, 'media');
          urls.push(url);
        }
      }
      setGalleryForm((prev) => ({
        ...prev,
        uploadedUrls: [...prev.uploadedUrls, ...urls],
        image: urls[0] || prev.image
      }));
    } finally {
      setUploadingGalleryFiles(false);
    }
  };

  const handleSaveGallery = (e: React.FormEvent) => {
    e.preventDefault();
    const imagesToAdd =
      galleryForm.uploadedUrls.length > 0 ? galleryForm.uploadedUrls : [galleryForm.image];

    const newPhotos: GalleryPhoto[] = imagesToAdd.map((imgUrl, idx) => ({
      id: `gp-${Date.now()}-${idx}`,
      image: imgUrl,
      event: galleryForm.event.trim() || 'Club Event',
      date: galleryForm.date.trim() || 'May 2026',
      year: galleryForm.year.trim() || '2026',
      avenue: galleryForm.avenue,
      album: galleryForm.album,
      project: galleryForm.project.trim() || galleryForm.event.trim() || 'Rotaract UCSC',
      tags: [galleryForm.avenue, 'Fellowship'],
      caption: galleryForm.caption.trim() || galleryForm.event.trim() || 'Rotaract moment',
      photographer: 'Rotaract Media',
      aspect: 'landscape',
      views: 1,
      photoCount: 1
    }));

    setGallery((prev) => [...newPhotos, ...prev]);

    // Update album photo count
    setAlbums((prev) =>
      prev.map((a) =>
        a.title === galleryForm.album
          ? { ...a, photos: a.photos + newPhotos.length }
          : a
      )
    );

    setShowGalleryModal(false);
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (confirm('Remove this photo from the gallery?')) {
      setGallery((prev) => prev.filter((p) => p.id !== photoId));
      if (isSupabaseConfigured) {
        await supabase.from('gallery_photos').delete().eq('id', photoId);
      }
    }
  };

  const filteredGallery = useMemo(() => {
    if (selectedAlbumFilter === 'all') return gallery;
    return gallery.filter((p) => p.album === selectedAlbumFilter);
  }, [gallery, selectedAlbumFilter]);

  // ─────────────────────────────────────────────────────────────────
  // LEADERSHIP FORM (CREATE + EDIT + DELETE + IMAGE UPLOAD)
  // ─────────────────────────────────────────────────────────────────
  const [showLeaderModal, setShowLeaderModal] = useState(false);
  const [editingLeaderIdx, setEditingLeaderIdx] = useState<number | null>(null);
  const [uploadingLeaderImg, setUploadingLeaderImg] = useState(false);
  const [leaderForm, setLeaderForm] = useState({
    name: '',
    role: '',
    committee: 'directors' as 'exco' | 'directors',
    avenue: 'Club Service',
    quote: 'Service Above Self',
    bio: '',
    linkedin: '',
    email: '',
    image: '/assets/leadership/directors/clubservicesdirector1.webp'
  });

  const openNewLeader = () => {
    setEditingLeaderIdx(null);
    setLeaderForm({
      name: '',
      role: '',
      committee: 'directors',
      avenue: 'Club Service',
      quote: 'Service Above Self',
      bio: '',
      linkedin: '',
      email: '',
      image: '/assets/leadership/directors/clubservicesdirector1.webp'
    });
    setShowLeaderModal(true);
  };

  const openEditLeader = (member: LeadershipMember, idx: number) => {
    setEditingLeaderIdx(idx);
    setLeaderForm({
      name: member.name,
      role: member.role,
      committee: member.committee || (member.avenue ? 'directors' : 'exco'),
      avenue: member.avenue || 'Club Service',
      quote: member.quote,
      bio: member.bio,
      linkedin: member.linkedin || '',
      email: member.email || '',
      image: member.image
    });
    setShowLeaderModal(true);
  };

  const handleSaveLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    const existingMember = editingLeaderIdx !== null ? leadership[editingLeaderIdx] : undefined;
    const memberId =
      existingMember?.id || `leader-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const orderIndex = editingLeaderIdx !== null ? editingLeaderIdx : 0;

    const updatedMember: LeadershipMember = {
      id: memberId,
      name: leaderForm.name.trim(),
      role: leaderForm.role.trim(),
      committee: leaderForm.committee,
      avenue: leaderForm.committee === 'directors' ? leaderForm.avenue : undefined,
      quote: leaderForm.quote.trim(),
      bio: leaderForm.bio.trim(),
      linkedin: leaderForm.linkedin.trim() || undefined,
      email: leaderForm.email.trim() || undefined,
      image: leaderForm.image.trim() || '/assets/leadership/directors/clubservicesdirector1.webp',
      accent: existingMember?.accent || 'gold'
    };

    if (editingLeaderIdx !== null) {
      setLeadership((prev) => prev.map((m, i) => (i === editingLeaderIdx ? updatedMember : m)));
    } else {
      setLeadership((prev) => [updatedMember, ...prev]);
    }
    setShowLeaderModal(false);

    if (isSupabaseConfigured) {
      const legacyPayload = {
        id: updatedMember.id,
        name: updatedMember.name,
        role: updatedMember.role,
        avenue: updatedMember.avenue || null,
        committee: updatedMember.committee || 'directors',
        image_url: updatedMember.image,
        quote: updatedMember.quote,
        bio: updatedMember.bio,
        linkedin_url: updatedMember.linkedin || null,
        order_index: orderIndex
      };

      const { error } = await supabase.from('leadership_members').upsert({
        ...legacyPayload,
        email: updatedMember.email || null
      });

      if (error) {
        const { error: retryError } = await supabase.from('leadership_members').upsert(legacyPayload);
        if (retryError) {
          console.error('Supabase leadership save failed:', retryError.message);
        }
      }
    }
  };

  const handleDeleteLeader = async (idx: number) => {
    if (!confirm('Remove this board member?')) return;
    const target = leadership[idx];
    setLeadership((prev) => prev.filter((_, i) => i !== idx));
    if (isSupabaseConfigured && target?.id) {
      const { error } = await supabase.from('leadership_members').delete().eq('id', target.id);
      if (error) {
        console.error('Supabase leadership delete failed:', error.message);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────
  // EVENTS TIMELINE FORM
  // ─────────────────────────────────────────────────────────────────
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [uploadingEventImg, setUploadingEventImg] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    avenue: 'Community Services',
    subtitle: '',
    date: '30th November 2026',
    targetDate: '2026-11-30T18:00:00',
    location: 'UCSC Premises',
    image: '/assets/events/mind-matters-3.jpg'
  });

  const openNewEvent = () => {
    setEditingEventId(null);
    setEventForm({
      title: '',
      avenue: 'Community Services',
      subtitle: '',
      date: '30th November 2026',
      targetDate: '2026-11-30T18:00:00',
      location: 'UCSC Premises',
      image: '/assets/events/mind-matters-3.jpg'
    });
    setShowEventModal(true);
  };

  const openEditEvent = (ev: EventItem) => {
    setEditingEventId(ev.id);
    setEventForm({
      title: ev.title,
      avenue: ev.avenue,
      subtitle: ev.subtitle || '',
      date: ev.date,
      targetDate: ev.targetDate,
      location: ev.location,
      image: ev.image
    });
    setShowEventModal(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingEventId || `ev-${Date.now()}`;
    const savedEvent: EventItem = {
      id,
      title: eventForm.title.trim(),
      avenue: eventForm.avenue.trim(),
      subtitle: eventForm.subtitle.trim() || undefined,
      date: eventForm.date.trim(),
      targetDate: eventForm.targetDate.trim(),
      location: eventForm.location.trim(),
      image: eventForm.image.trim() || '/assets/events/mind-matters-3.jpg'
    };

    if (editingEventId) {
      setEvents((prev) => prev.map((ev) => (ev.id === id ? savedEvent : ev)));
    } else {
      setEvents((prev) => [savedEvent, ...prev]);
    }
    setShowEventModal(false);
  };

  const handleDeleteEvent = (id: string) => {
    if (confirm('Delete this upcoming event?')) {
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
    }
  };

  return (
    <div className="flex min-h-screen bg-[#080506] text-white selection:bg-[#C5A047] selection:text-black">
      {/* ── SIDEBAR ──────────────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col justify-between border-r border-white/10 bg-[#0E0A10] p-6 lg:flex">
        <div>
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/Logo-White-1.png"
              alt="Rotaract UCSC"
              className="h-10 w-auto object-contain brightness-0 invert"
            />
          </Link>
          <div className="mt-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C5A047]" />
            <span className="font-grotesk text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A047]">
              Admin Workspace
            </span>
          </div>

          <nav className="mt-8 space-y-1.5">
            {[
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'blogs', label: 'Blog & Journal', icon: BookOpen },
              { id: 'projects', label: 'Projects Catalog', icon: FolderHeart },
              { id: 'gallery', label: 'Gallery & Albums', icon: ImageIcon },
              { id: 'leadership', label: 'Leadership Board', icon: Users },
              { id: 'events', label: 'Events Timeline', icon: CalendarDays },
              { id: 'inquiries', label: 'Contact Messages', icon: Mail },
              { id: 'settings', label: 'Database & Sync', icon: Database }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as AdminTab)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-xs font-semibold uppercase tracking-wider transition ${
                  activeTab === id
                    ? 'bg-[#C5A047] font-bold text-black shadow-lg shadow-[#C5A047]/20'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-white/60 hover:bg-white/5 hover:text-[#C5A047]"
          >
            <span>View Public Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────── */}
      <div className="flex-1 lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0E0A10]/80 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="font-cormorant text-2xl font-light uppercase tracking-wider text-white">
              {activeTab === 'overview' && 'Executive Overview'}
              {activeTab === 'blogs' && 'Blog & Stories Manager'}
              {activeTab === 'projects' && 'Projects Catalog'}
              {activeTab === 'gallery' && 'Gallery & Albums Vault'}
              {activeTab === 'leadership' && 'Leadership & Board'}
              {activeTab === 'events' && 'Upcoming Events Timeline'}
              {activeTab === 'inquiries' && 'Contact Inquiries'}
              {activeTab === 'settings' && 'Database & Keys Setup'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                isSupabaseConfigured
                  ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                  : 'border border-amber-500/30 bg-amber-500/15 text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>{isSupabaseConfigured ? 'Supabase Live' : 'Test Mode (Local Storage)'}</span>
            </div>

            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white/80 transition hover:border-[#C5A047] hover:text-[#C5A047] sm:flex"
            >
              Public Site <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-[#0E0A10] px-4 py-2.5 lg:hidden">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'blogs', label: 'Blogs' },
            { id: 'projects', label: 'Projects' },
            { id: 'gallery', label: 'Gallery' },
            { id: 'leadership', label: 'Leadership' },
            { id: 'events', label: 'Events' },
            { id: 'settings', label: 'DB' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as AdminTab)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase ${
                activeTab === t.id ? 'bg-[#C5A047] text-black' : 'bg-white/5 text-white/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <main className="p-6 sm:p-10">
          {/* ──────────────── OVERVIEW TAB ───────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Published Blogs', value: articles.length, icon: BookOpen, tab: 'blogs' },
                  { label: 'Projects Catalog', value: projects.length, icon: FolderHeart, tab: 'projects' },
                  { label: 'Gallery Albums', value: albums.length, icon: ImageIcon, tab: 'gallery' },
                  { label: 'Board Members', value: leadership.length, icon: Users, tab: 'leadership' }
                ].map(({ label, value, icon: Icon, tab }) => (
                  <button
                    key={label}
                    onClick={() => setActiveTab(tab as AdminTab)}
                    className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 p-6 text-left transition hover:border-[#C5A047]/50 hover:bg-white/10"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
                        {label}
                      </p>
                      <p className="mt-2 font-cormorant text-4xl font-light text-white">{value}</p>
                    </div>
                    <div className="rounded-2xl border border-[#C5A047]/30 bg-[#C5A047]/10 p-3 text-[#C5A047]">
                      <Icon className="h-6 w-6" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#120E15] p-6">
                <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                  Blog Engagement Snapshot
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/50">Total Reads</p>
                      <p className="mt-1 font-cormorant text-3xl font-light text-white">
                        {articles.reduce((s, a) => s + (a.popular || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <Eye className="h-5 w-5 text-[#C5A047]" />
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/50">Total Likes</p>
                      <p className="mt-1 font-cormorant text-3xl font-light text-white">
                        {articles.reduce((s, a) => s + (a.likes || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <Heart className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/50">Total Saves</p>
                      <p className="mt-1 font-cormorant text-3xl font-light text-white">
                        {articles.reduce((s, a) => s + (a.saves || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <Bookmark className="h-5 w-5 text-[#C5A047]" />
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#C5A047]/30 bg-[#120E15] p-8">
                <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                  Quick Actions
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setActiveTab('blogs');
                      openNewArticle();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F]"
                  >
                    <Plus className="h-4 w-4" /> Write New Blog Post
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('projects');
                      openNewProject();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047]"
                  >
                    <Plus className="h-4 w-4" /> Add New Project
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('gallery');
                      openNewAlbum();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047]"
                  >
                    <Plus className="h-4 w-4" /> Create Gallery Album
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('gallery');
                      setShowGalleryModal(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047]"
                  >
                    <Upload className="h-4 w-4" /> Upload Photos
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ──────────────── BLOG STORIES TAB ───────────────────── */}
          {activeTab === 'blogs' && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                    All Journal Stories
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Write, edit, set visibility (Public/Private), and publish dispatches.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openNewArticle}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Write Article
                </button>
              </div>

              {/* Blog Analytics Bar */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Public / Private',
                    value: `${articles.filter((a) => a.visibility !== 'private').length} / ${articles.filter((a) => a.visibility === 'private').length}`,
                    icon: BookOpen
                  },
                  {
                    label: 'Total Readers',
                    value: articles.reduce((s, a) => s + (a.popular || 0), 0).toLocaleString(),
                    icon: Eye
                  },
                  {
                    label: 'Total Likes',
                    value: articles.reduce((s, a) => s + (a.likes || 0), 0).toLocaleString(),
                    icon: Heart
                  },
                  {
                    label: 'Total Saves',
                    value: articles.reduce((s, a) => s + (a.saves || 0), 0).toLocaleString(),
                    icon: Bookmark
                  }
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#120E15] px-5 py-4"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                        {label}
                      </p>
                      <p className="mt-1 font-cormorant text-3xl font-light text-white">{value}</p>
                    </div>
                    <div className="rounded-xl border border-[#C5A047]/30 bg-[#C5A047]/10 p-2.5 text-[#C5A047]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 overflow-x-auto rounded-3xl border border-white/10 bg-[#120E15]">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-white/10 bg-white/5 uppercase tracking-wider text-white/50">
                    <tr>
                      <th className="p-4 pl-6">Title</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Visibility</th>
                      <th className="p-4">Stats (Reads / Likes / Saves)</th>
                      <th className="p-4">Author</th>
                      <th className="p-4">Date</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {articles.map((item) => {
                      const isPrivate = item.visibility === 'private';
                      return (
                        <tr key={item.id} className="transition hover:bg-white/5">
                          <td className="p-4 pl-6 font-semibold text-white">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt=""
                                className="h-10 w-14 rounded-lg object-cover"
                              />
                              <div>
                                <p className="font-semibold text-white">{item.title}</p>
                                <p className="text-[11px] text-white/40">{item.readingTime}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="rounded-full bg-[#C5A047]/15 px-2.5 py-1 text-[11px] font-bold text-[#C5A047]">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => toggleArticleVisibility(item.id)}
                              title="Click to toggle Public / Private"
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                                isPrivate
                                  ? 'border border-amber-400/30 bg-amber-400/15 text-amber-300'
                                  : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                              }`}
                            >
                              {isPrivate ? (
                                <>
                                  <Lock className="h-3 w-3" /> Private
                                </>
                              ) : (
                                <>
                                  <Globe className="h-3 w-3" /> Public
                                </>
                              )}
                            </button>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-3 text-[11px] text-white/75">
                              <span className="inline-flex items-center gap-1" title="Reads">
                                <Eye className="h-3.5 w-3.5 text-[#C5A047]" />
                                {item.popular || 0}
                              </span>
                              <span className="inline-flex items-center gap-1" title="Likes">
                                <Heart className="h-3.5 w-3.5 text-red-400" />
                                {item.likes || 0}
                              </span>
                              <span className="inline-flex items-center gap-1" title="Saves">
                                <Bookmark className="h-3.5 w-3.5 text-[#C5A047]" />
                                {item.saves || 0}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 text-white/70">{item.author}</td>
                          <td className="p-4 text-white/50">{item.date}</td>
                          <td className="p-4 pr-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!isPrivate && (
                                <Link
                                  to={`/blog/${item.id}`}
                                  target="_blank"
                                  className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-[#C5A047]"
                                  title="Preview Article"
                                >
                                  <Eye className="h-4 w-4" />
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditArticle(item)}
                                className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-[#C5A047]"
                                title="Edit Article"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteArticle(item.id)}
                                className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ──────────────── PROJECTS TAB ───────────────────────── */}
          {activeTab === 'projects' && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                    Projects Catalog
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Edit stories, objectives, volunteers, images, gallery links, and Public/Private visibility.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openNewProject}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Add Project
                </button>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => {
                  const isPrivate = proj.visibility === 'private';
                  return (
                    <div
                      key={proj.id}
                      className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] p-5 shadow-lg"
                    >
                      <div>
                        <div className="relative">
                          <img
                            src={proj.image}
                            alt={proj.title}
                            className="aspect-[16/10] w-full rounded-2xl object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => toggleProjectVisibility(proj.id)}
                            title="Click to toggle Public / Private"
                            className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase backdrop-blur-md transition ${
                              isPrivate
                                ? 'border border-amber-400/40 bg-black/75 text-amber-300'
                                : 'border border-emerald-400/40 bg-black/75 text-emerald-300'
                            }`}
                          >
                            {isPrivate ? (
                              <>
                                <Lock className="h-3 w-3" /> Private
                              </>
                            ) : (
                              <>
                                <Globe className="h-3 w-3" /> Public
                              </>
                            )}
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-between text-xs font-bold uppercase text-[#C5A047]">
                          <span className="truncate">{proj.avenue}</span>
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white">
                            {proj.status}
                          </span>
                        </div>
                        <h3 className="mt-2 font-cormorant text-xl font-light uppercase text-white">
                          {proj.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-white/60 line-clamp-2">
                          {proj.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-white/50">
                        <span>
                          {proj.volunteers} Volunteers · {proj.photos} Photos
                        </span>
                        <div className="flex items-center gap-1">
                          {!isPrivate && (
                            <Link
                              to={`/projects/${proj.id}`}
                              target="_blank"
                              className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-[#C5A047]"
                              title="View Project Page"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditProject(proj)}
                            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-[#C5A047]"
                            title="Edit Project"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj.id)}
                            className="rounded-lg p-1.5 text-red-400 transition hover:bg-red-500/10"
                            title="Delete Project"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ──────────────── GALLERY & ALBUMS TAB ───────────────── */}
          {activeTab === 'gallery' && (
            <div className="space-y-12">
              {/* SECTION A: ALBUMS / GALLERIES */}
              <div>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                      Gallery Albums
                    </h2>
                    <p className="mt-1 text-xs text-white/50">
                      Create new galleries, update album details, link to projects, or set Private.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={openNewAlbum}
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047] hover:text-[#C5A047]"
                    >
                      <Plus className="h-4 w-4" /> Create Album
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryForm({
                          caption: '',
                          event: 'General Meeting',
                          avenue: 'Club Service',
                          album:
                            selectedAlbumFilter !== 'all'
                              ? selectedAlbumFilter
                              : albums[0]?.title || 'A New Chapter',
                          project: '',
                          date: 'May 2026',
                          year: '2026',
                          image: '/assets/gallery/1000198113.jpg.webp',
                          uploadedUrls: []
                        });
                        setShowGalleryModal(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                    >
                      <Upload className="h-4 w-4" /> Upload Photos
                    </button>
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {albums.map((album) => {
                    const isPrivate = album.visibility === 'private';
                    const livePhotoCount = gallery.filter((p) => p.album === album.title).length;
                    const isSelected = selectedAlbumFilter === album.title;
                    return (
                      <div
                        key={album.id}
                        className={`flex flex-col justify-between overflow-hidden rounded-3xl border bg-[#120E15] p-4 transition ${
                          isSelected ? 'border-[#C5A047]' : 'border-white/10'
                        }`}
                      >
                        <div>
                          <div className="relative">
                            <img
                              src={album.image}
                              alt={album.title}
                              className="aspect-[16/10] w-full rounded-2xl object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => toggleAlbumVisibility(album.id)}
                              className={`absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-md ${
                                isPrivate
                                  ? 'bg-black/75 text-amber-300'
                                  : 'bg-black/75 text-emerald-300'
                              }`}
                            >
                              {isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                              {isPrivate ? 'Private' : 'Public'}
                            </button>
                          </div>
                          <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                            {album.avenue} · {album.date}
                          </p>
                          <h3 className="mt-1 font-cormorant text-xl font-light uppercase text-white">
                            {album.title}
                          </h3>
                          <p className="mt-1 text-xs text-white/55 line-clamp-2">
                            {album.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedAlbumFilter(isSelected ? 'all' : album.title)
                            }
                            className="font-semibold text-[#C5A047] hover:underline"
                          >
                            {isSelected ? 'Showing Photos' : `Filter (${livePhotoCount || album.photos})`}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditAlbum(album)}
                              className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-[#C5A047]"
                              title="Edit Album"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAlbum(album)}
                              className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                              title="Delete Album"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION B: PHOTO GRID WITH DELETE */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-cormorant text-2xl font-light uppercase tracking-wider">
                    Photos ({filteredGallery.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAlbumFilter('all')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        selectedAlbumFilter === 'all'
                          ? 'bg-[#C5A047] text-black'
                          : 'bg-white/5 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      All Albums
                    </button>
                    {albums.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelectedAlbumFilter(a.title)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          selectedAlbumFilter === a.title
                            ? 'bg-[#C5A047] text-black'
                            : 'bg-white/5 text-white/70 hover:bg-white/10'
                        }`}
                      >
                        {a.title}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {filteredGallery.map((item) => (
                    <div
                      key={item.id}
                      className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[#120E15]"
                    >
                      <img
                        src={item.image}
                        alt={item.caption}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(item.id)}
                        title="Delete Photo"
                        className="absolute right-2.5 top-2.5 rounded-full bg-black/75 p-2 text-red-400 opacity-0 backdrop-blur-md transition hover:bg-red-500 hover:text-white group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3">
                        <p className="truncate text-xs font-semibold text-white">{item.event}</p>
                        <p className="truncate text-[10px] text-[#C5A047]">
                          {item.album} · {item.avenue}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ──────────────── LEADERSHIP TAB ─────────────────────── */}
          {activeTab === 'leadership' && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                    Executive Board & Directors
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Add, edit, or remove board members. Changes appear live on the Leadership page.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openNewLeader}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Add Board Member
                </button>
              </div>

              {(
                [
                  {
                    title: 'Executive Committee',
                    entries: leadership
                      .map((member, realIdx) => ({ member, realIdx }))
                      .filter(({ member }) => member.committee !== 'directors')
                  },
                  {
                    title: 'Avenue Directors',
                    entries: leadership
                      .map((member, realIdx) => ({ member, realIdx }))
                      .filter(({ member }) => member.committee === 'directors')
                  }
                ] as const
              ).map(({ title, entries }) => (
                <div key={title} className="mt-10">
                  <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-2">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                      {title}
                    </h3>
                    <span className="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/50">
                      {entries.length}
                    </span>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {entries.map(({ member, realIdx }) => (
                      <div
                        key={member.id || `${member.name}-${realIdx}`}
                        className="group relative flex flex-col items-center rounded-3xl border border-white/10 bg-[#120E15] p-6 text-center"
                      >
                        <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => openEditLeader(member, realIdx)}
                            className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:text-[#C5A047]"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLeader(realIdx)}
                            className="rounded-lg bg-white/10 p-1.5 text-red-400 hover:bg-red-500/20"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <img
                          src={member.image}
                          alt={member.name}
                          className="h-24 w-24 rounded-full border-2 border-[#C5A047] object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/Logo-White-1.png';
                          }}
                        />
                        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#C5A047]">
                          {member.avenue ? `${member.role} · ${member.avenue}` : member.role}
                        </p>
                        <h3 className="mt-1 font-cormorant text-xl font-light text-white">
                          {member.name}
                        </h3>
                        <p className="mt-2 text-xs italic text-white/60 line-clamp-2">
                          &ldquo;{member.quote}&rdquo;
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-2 border-t border-white/10 pt-3">
                          <span
                            title={member.linkedin ? `LinkedIn: ${member.linkedin}` : 'Using default LinkedIn link'}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                              member.linkedin
                                ? 'border-[#C5A047]/60 bg-[#C5A047]/15 text-[#C5A047]'
                                : 'border-white/15 bg-white/5 text-white/30'
                            }`}
                          >
                            <Linkedin className="h-3.5 w-3.5" />
                          </span>
                          <span
                            title={member.email ? `Email: ${member.email}` : 'Using default club email'}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                              member.email
                                ? 'border-[#C5A047]/60 bg-[#C5A047]/15 text-[#C5A047]'
                                : 'border-white/15 bg-white/5 text-white/30'
                            }`}
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ──────────────── EVENTS TIMELINE TAB ────────────────── */}
          {activeTab === 'events' && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                    Upcoming Events Timeline
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Manage the upcoming events and countdown timers shown on the Home page.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openNewEvent}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Add Event
                </button>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] p-5"
                  >
                    <div>
                      <img
                        src={ev.image}
                        alt={ev.title}
                        className="aspect-[16/10] w-full rounded-2xl object-cover"
                      />
                      <p className="mt-4 text-xs font-bold uppercase text-[#C5A047]">{ev.avenue}</p>
                      <h3 className="mt-1 font-cormorant text-2xl font-light uppercase text-white">
                        {ev.title}
                      </h3>
                      {ev.subtitle && (
                        <p className="mt-1 text-xs text-white/60">{ev.subtitle}</p>
                      )}
                      <p className="mt-3 text-[11px] text-white/50">
                        {ev.date} · {ev.location}
                      </p>
                    </div>
                    <div className="mt-4 flex justify-end gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-[#C5A047]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ──────────────── INQUIRIES TAB ──────────────────────── */}
          {activeTab === 'inquiries' && (
            <div>
              <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                Contact Messages
              </h2>
              <p className="mt-1 text-xs text-white/50">
                Messages submitted by visitors through the contact form.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  {
                    name: 'Kavindu Senarath',
                    email: 'kavindu@gmail.com',
                    subject: 'Partnership Proposal for Mind Matters 3.0',
                    date: 'Yesterday at 3:45 PM',
                    message:
                      'Hello team, we represent a youth mental wellness collective and would love to collaborate on your upcoming community service workshop.'
                  },
                  {
                    name: 'Amali Wickramasinghe',
                    email: 'amali.w@outlook.com',
                    subject: 'Blood Donation Registration Query',
                    date: 'May 12, 2026',
                    message:
                      'Is the Life Drops blood donation open to non-UCSC university undergraduates as well? We would like to send a cohort of 15 student donors.'
                  }
                ].map((msg, i) => (
                  <div
                    key={i}
                    className="rounded-3xl border border-white/10 bg-[#120E15] p-6 shadow-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-white">{msg.name}</h4>
                        <p className="text-xs text-[#C5A047]">{msg.email}</p>
                      </div>
                      <span className="text-[11px] text-white/40">{msg.date}</span>
                    </div>
                    <p className="mt-3 text-xs font-semibold text-white/90">
                      Subject: {msg.subject}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-white/70">{msg.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ──────────────── SETTINGS / DATABASE TAB ────────────── */}
          {activeTab === 'settings' && (
            <div className="max-w-3xl space-y-8">
              <div>
                <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                  Supabase Live Connection
                </h2>
                <p className="mt-1 text-xs text-white/50">
                  Connect your live Supabase cloud database to persist changes automatically across all devices.
                </p>
              </div>

              <div className="rounded-3xl border border-[#C5A047]/30 bg-[#120E15] p-8">
                <div className="flex items-center gap-3">
                  <Database className="h-6 w-6 text-[#C5A047]" />
                  <div>
                    <h4 className="font-semibold text-white">How to connect Supabase:</h4>
                    <p className="text-xs text-white/60">Follow these 3 simple steps to go live:</p>
                  </div>
                </div>

                <ol className="mt-6 space-y-4 text-xs text-white/80">
                  <li className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">
                      1
                    </span>
                    <span>
                      Create a project at{' '}
                      <a
                        href="https://supabase.com"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#C5A047] underline"
                      >
                        supabase.com
                      </a>
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">
                      2
                    </span>
                    <span>
                      Go to <strong>SQL Editor</strong> in Supabase, open{' '}
                      <code className="rounded bg-black px-1.5 py-0.5 text-[#C5A047]">
                        supabase-schema.sql
                      </code>{' '}
                      from this project, and click <strong>Run</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">
                      3
                    </span>
                    <span>
                      In your Vercel project settings (or local{' '}
                      <code className="rounded bg-black px-1.5 py-0.5 text-[#C5A047]">.env</code>),
                      add:
                      <div className="mt-2 rounded-xl bg-black/60 p-3 font-mono text-[11px] text-[#C5A047]">
                        VITE_SUPABASE_URL=https://your-project.supabase.co
                        <br />
                        VITE_SUPABASE_ANON_KEY=your-anon-key-here
                      </div>
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* FULL-SCREEN BLOG & JOURNAL WRITING STUDIO                     */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isBlogEditorOpen && (
        <BlogEditorPanel
          initialArticle={editingArticle}
          authors={authorOptions}
          onSave={handleSaveArticle}
          onClose={() => {
            setIsBlogEditorOpen(false);
            setEditingArticle(null);
          }}
        />
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: CREATE / EDIT PROJECT (FULL DETAILS)                   */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-cormorant text-2xl font-light uppercase text-white">
                {editingProjectId ? 'Edit Project Details' : 'Add New Project'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProjectModal(false)}
                className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-6 space-y-5 text-xs">
              {/* Visibility & Status Row */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block uppercase text-white/70">Visibility</label>
                  <select
                    value={projectForm.visibility}
                    onChange={(e) =>
                      setProjectForm({
                        ...projectForm,
                        visibility: e.target.value as 'public' | 'private'
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="public">Public (Visible on Site)</option>
                    <option value="private">Private (Hidden)</option>
                  </select>
                </div>

                <div>
                  <label className="block uppercase text-white/70">Status</label>
                  <select
                    value={projectForm.status}
                    onChange={(e) =>
                      setProjectForm({
                        ...projectForm,
                        status: e.target.value as 'Ongoing' | 'Completed'
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block uppercase text-white/70">Avenue</label>
                  <select
                    value={projectForm.avenue}
                    onChange={(e) => setProjectForm({ ...projectForm, avenue: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    {AVENUES_LIST.map((av) => (
                      <option key={av}>{av}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cover Image Upload + URL */}
              <div>
                <label className="block uppercase text-white/70">Project Cover Image</label>
                <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <img
                    src={projectForm.image}
                    alt="Preview"
                    className="h-20 w-32 shrink-0 rounded-xl border border-white/15 object-cover"
                  />
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#C5A047]/50 bg-[#C5A047]/10 px-4 py-2 font-semibold text-[#C5A047] hover:bg-[#C5A047]/20">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingProjectImg ? 'Uploading...' : 'Upload Project Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingProjectImg(true);
                          try {
                            const url = await uploadImage(file, 'media');
                            setProjectForm((prev) => ({ ...prev, image: url }));
                          } finally {
                            setUploadingProjectImg(false);
                          }
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={projectForm.image}
                      onChange={(e) => setProjectForm({ ...projectForm, image: e.target.value })}
                      placeholder="/assets/projects/achieve-beyond.jpg"
                      className="w-full rounded-xl border border-white/15 bg-white/5 p-2.5 text-white outline-none focus:border-[#C5A047]"
                    />
                  </div>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block uppercase text-white/70">Project Name *</label>
                  <input
                    required
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    placeholder="e.g. Achieve Beyond 3.0"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Category</label>
                  <input
                    value={projectForm.category}
                    onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                    placeholder="e.g. Professional Skills"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              {/* Metrics Row: Volunteers, Photos, Date, Year */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block uppercase text-white/70">Volunteers</label>
                  <input
                    type="number"
                    value={projectForm.volunteers}
                    onChange={(e) => setProjectForm({ ...projectForm, volunteers: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Moments Captured</label>
                  <input
                    type="number"
                    value={projectForm.photos}
                    onChange={(e) => setProjectForm({ ...projectForm, photos: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Project Date</label>
                  <input
                    value={projectForm.date}
                    onChange={(e) => setProjectForm({ ...projectForm, date: e.target.value })}
                    placeholder="May 2026"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Year</label>
                  <input
                    value={projectForm.year}
                    onChange={(e) => setProjectForm({ ...projectForm, year: e.target.value })}
                    placeholder="2026"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              {/* Organising Team, Collaboration, Linked Gallery */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block uppercase text-white/70">Organising Team</label>
                  <input
                    value={projectForm.organisingTeam}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, organisingTeam: e.target.value })
                    }
                    placeholder="Professional Development Avenue"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">In Collaboration With</label>
                  <input
                    value={projectForm.collaboration}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, collaboration: e.target.value })
                    }
                    placeholder="Rotary Club of Colombo..."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Linked Gallery Album</label>
                  <select
                    value={projectForm.galleryAlbumId}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, galleryAlbumId: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="">None</option>
                    {albums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Hero Description */}
              <div>
                <label className="block uppercase text-white/70">Short Summary / Description *</label>
                <textarea
                  rows={2}
                  required
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  placeholder="Summary shown on project cards and hero banner..."
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              {/* Story Heading & Paragraphs */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div>
                  <label className="block uppercase text-white/70">Story Section Heading</label>
                  <input
                    value={projectForm.storyTitle}
                    onChange={(e) => setProjectForm({ ...projectForm, storyTitle: e.target.value })}
                    placeholder="Purpose made tangible."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">
                    The Story Paragraphs (separate paragraphs with a blank line)
                  </label>
                  <textarea
                    rows={4}
                    value={projectForm.storyParagraphsText}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, storyParagraphsText: e.target.value })
                    }
                    placeholder="Write the full project story..."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">
                    Objectives (one objective per line)
                  </label>
                  <textarea
                    rows={3}
                    value={projectForm.objectivesText}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, objectivesText: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-6 py-2.5 font-bold uppercase text-black"
                >
                  {editingProjectId ? 'Update Project' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: CREATE / EDIT GALLERY ALBUM                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAlbumModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-cormorant text-2xl font-light uppercase text-white">
                {editingAlbumId ? 'Edit Gallery Album' : 'Create New Gallery Album'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAlbumModal(false)}
                className="rounded-full p-1 text-white/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAlbum} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/70">Album Title *</label>
                <input
                  required
                  value={albumForm.title}
                  onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
                  placeholder="e.g. Achieve Beyond 3.0 Moments"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Avenue</label>
                  <select
                    value={albumForm.avenue}
                    onChange={(e) => setAlbumForm({ ...albumForm, avenue: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    {AVENUES_LIST.map((av) => (
                      <option key={av}>{av}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block uppercase text-white/70">Date</label>
                  <input
                    value={albumForm.date}
                    onChange={(e) => setAlbumForm({ ...albumForm, date: e.target.value })}
                    placeholder="May 2026"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Visibility</label>
                  <select
                    value={albumForm.visibility}
                    onChange={(e) =>
                      setAlbumForm({
                        ...albumForm,
                        visibility: e.target.value as 'public' | 'private'
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div>
                  <label className="block uppercase text-white/70">Link to Project</label>
                  <select
                    value={albumForm.linkedProjectId}
                    onChange={(e) =>
                      setAlbumForm({ ...albumForm, linkedProjectId: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block uppercase text-white/70">Cover Image</label>
                <div className="mt-1.5 flex items-center gap-3">
                  <img
                    src={albumForm.image}
                    alt="Album cover"
                    className="h-14 w-20 rounded-xl object-cover"
                  />
                  <label className="cursor-pointer rounded-xl border border-[#C5A047]/40 bg-[#C5A047]/10 px-3 py-2 font-semibold text-[#C5A047] hover:bg-[#C5A047]/20">
                    {uploadingAlbumCover ? 'Uploading...' : 'Upload Cover'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingAlbumCover(true);
                        try {
                          const url = await uploadImage(file, 'media');
                          setAlbumForm((prev) => ({ ...prev, image: url }));
                        } finally {
                          setUploadingAlbumCover(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block uppercase text-white/70">Description</label>
                <textarea
                  rows={2}
                  value={albumForm.description}
                  onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
                  placeholder="Short description of this album..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAlbumModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-5 py-2 font-bold uppercase text-black"
                >
                  {editingAlbumId ? 'Update Album' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: UPLOAD GALLERY PHOTOS (SINGLE OR MULTIPLE)             */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showGalleryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-cormorant text-2xl font-light uppercase text-white">
                Upload Photos to Gallery
              </h3>
              <button
                type="button"
                onClick={() => setShowGalleryModal(false)}
                className="rounded-full p-1 text-white/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGallery} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/70">Select Album *</label>
                <select
                  value={galleryForm.album}
                  onChange={(e) => setGalleryForm({ ...galleryForm, album: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                >
                  {albums.map((a) => (
                    <option key={a.id} value={a.title}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block uppercase text-white/70">Upload Images (Multiple Allowed)</label>
                <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/20 bg-white/5 p-6 text-center transition hover:border-[#C5A047]">
                  <Upload className="h-6 w-6 text-[#C5A047]" />
                  <span className="mt-2 font-semibold text-white">
                    {uploadingGalleryFiles
                      ? 'Processing images...'
                      : galleryForm.uploadedUrls.length > 0
                        ? `${galleryForm.uploadedUrls.length} image(s) ready to upload`
                        : 'Click to select one or more photos'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleGalleryMultiUpload(e.target.files)}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Event Name</label>
                  <input
                    value={galleryForm.event}
                    onChange={(e) => setGalleryForm({ ...galleryForm, event: e.target.value })}
                    placeholder="e.g. Installation Ceremony"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Avenue</label>
                  <select
                    value={galleryForm.avenue}
                    onChange={(e) => setGalleryForm({ ...galleryForm, avenue: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    {AVENUES_LIST.map((av) => (
                      <option key={av}>{av}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block uppercase text-white/70">Caption</label>
                <input
                  value={galleryForm.caption}
                  onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                  placeholder="Short caption for these photos..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGalleryModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-5 py-2 font-bold uppercase text-black"
                >
                  Upload to Gallery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: ADD / EDIT LEADERSHIP                                  */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showLeaderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <h3 className="font-cormorant text-2xl font-light uppercase text-white">
              {editingLeaderIdx !== null ? 'Edit Board Member' : 'Add Board Member'}
            </h3>
            <form onSubmit={handleSaveLeader} className="mt-6 space-y-4 text-xs">
              <div className="flex items-center gap-4">
                <img
                  src={leaderForm.image}
                  alt="Portrait"
                  className="h-16 w-16 rounded-full border border-[#C5A047] object-cover"
                />
                <label className="cursor-pointer rounded-xl border border-[#C5A047]/40 bg-[#C5A047]/10 px-3 py-2 font-semibold text-[#C5A047]">
                  {uploadingLeaderImg ? 'Uploading...' : 'Upload Portrait'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingLeaderImg(true);
                      try {
                        const url = await uploadImage(file, 'media');
                        setLeaderForm((prev) => ({ ...prev, image: url }));
                      } finally {
                        setUploadingLeaderImg(false);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Full Name *</label>
                  <input
                    required
                    value={leaderForm.name}
                    onChange={(e) => setLeaderForm({ ...leaderForm, name: e.target.value })}
                    placeholder="e.g. Rtr. Dilshan Silva"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Role / Designation *</label>
                  <input
                    required
                    value={leaderForm.role}
                    onChange={(e) => setLeaderForm({ ...leaderForm, role: e.target.value })}
                    placeholder="e.g. Vice President"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Committee</label>
                  <select
                    value={leaderForm.committee}
                    onChange={(e) =>
                      setLeaderForm({
                        ...leaderForm,
                        committee: e.target.value as 'exco' | 'directors'
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                  >
                    <option value="exco">Executive Committee</option>
                    <option value="directors">Avenue Director</option>
                  </select>
                </div>
                {leaderForm.committee === 'directors' && (
                  <div>
                    <label className="block uppercase text-white/70">Avenue</label>
                    <select
                      value={leaderForm.avenue}
                      onChange={(e) => setLeaderForm({ ...leaderForm, avenue: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                    >
                      {AVENUES_LIST.map((av) => (
                        <option key={av}>{av}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block uppercase text-white/70">Signature Quote</label>
                <input
                  value={leaderForm.quote}
                  onChange={(e) => setLeaderForm({ ...leaderForm, quote: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block uppercase text-white/70">LinkedIn Profile URL</label>
                  <input
                    type="text"
                    value={leaderForm.linkedin}
                    onChange={(e) => setLeaderForm({ ...leaderForm, linkedin: e.target.value })}
                    placeholder="https://linkedin.com/in/username"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Email Address</label>
                  <input
                    type="email"
                    value={leaderForm.email}
                    onChange={(e) => setLeaderForm({ ...leaderForm, email: e.target.value })}
                    placeholder="name@rotaractucsc.org"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-white/70">
                  Short Bio (Optional · Blog Author Profile)
                </label>
                <textarea
                  rows={2}
                  value={leaderForm.bio}
                  onChange={(e) => setLeaderForm({ ...leaderForm, bio: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLeaderModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-5 py-2 font-bold uppercase text-black"
                >
                  {editingLeaderIdx !== null ? 'Update Member' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: ADD / EDIT UPCOMING EVENT                              */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <h3 className="font-cormorant text-2xl font-light uppercase text-white">
              {editingEventId ? 'Edit Upcoming Event' : 'Add Upcoming Event'}
            </h3>
            <form onSubmit={handleSaveEvent} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/70">Event Title *</label>
                <input
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  placeholder="e.g. Mind Matters 3.0"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Avenue</label>
                  <input
                    value={eventForm.avenue}
                    onChange={(e) => setEventForm({ ...eventForm, avenue: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Location</label>
                  <input
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-white/70">Display Date</label>
                  <input
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    placeholder="26th October 2026"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-white/70">Countdown Target</label>
                  <input
                    value={eventForm.targetDate}
                    onChange={(e) => setEventForm({ ...eventForm, targetDate: e.target.value })}
                    placeholder="2026-10-26T09:00:00"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              </div>
              <div>
                <label className="block uppercase text-white/70">Event Poster</label>
                <div className="mt-1.5 flex items-center gap-3">
                  <img
                    src={eventForm.image}
                    alt="Event"
                    className="h-14 w-20 rounded-xl object-cover"
                  />
                  <label className="cursor-pointer rounded-xl border border-[#C5A047]/40 bg-[#C5A047]/10 px-3 py-2 font-semibold text-[#C5A047]">
                    {uploadingEventImg ? 'Uploading...' : 'Upload Poster'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingEventImg(true);
                        try {
                          const url = await uploadImage(file, 'media');
                          setEventForm((prev) => ({ ...prev, image: url }));
                        } finally {
                          setUploadingEventImg(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-5 py-2 font-bold uppercase text-black"
                >
                  {editingEventId ? 'Update Event' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
