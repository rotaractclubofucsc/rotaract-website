import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  Database,
  ExternalLink,
  Eye,
  FolderHeart,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users
} from 'lucide-react';
import { ARTICLES, Article } from '../../lib/blogData';
import { BlogEditorPanel, AuthorOption } from '../../components/admin/BlogEditorPanel';
import { PROJECT_CATALOG, AvenueProject } from '../../lib/impactData';
import { DIRECTORS, EXECUTIVE_COMMITTEE, LeadershipMember } from '../../lib/leadershipData';
import { GALLERY_PHOTOS, GalleryPhoto } from '../../lib/galleryData';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

type AdminTab = 'overview' | 'blogs' | 'projects' | 'leadership' | 'gallery' | 'inquiries' | 'settings';

export function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('blogs');

  // State initialized with real data (supports local live mutations in state & localStorage)
  const [articles, setArticles] = useState<Article[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_articles');
    return saved ? JSON.parse(saved) : ARTICLES;
  });

  const [projects, setProjects] = useState<AvenueProject[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_projects');
    return saved ? JSON.parse(saved) : PROJECT_CATALOG;
  });

  const [leadership, setLeadership] = useState<LeadershipMember[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_leadership');
    return saved ? JSON.parse(saved) : [...EXECUTIVE_COMMITTEE, ...DIRECTORS];
  });

  const [gallery, setGallery] = useState<GalleryPhoto[]>(() => {
    const saved = localStorage.getItem('rotaract_admin_gallery');
    return saved ? JSON.parse(saved) : GALLERY_PHOTOS;
  });

  // Sync to localStorage & notify public blog views
  useEffect(() => {
    localStorage.setItem('rotaract_admin_articles', JSON.stringify(articles));
    window.dispatchEvent(new Event('rotaract_articles_updated'));
  }, [articles]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_leadership', JSON.stringify(leadership));
  }, [leadership]);

  useEffect(() => {
    localStorage.setItem('rotaract_admin_gallery', JSON.stringify(gallery));
  }, [gallery]);

  // Modals state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showLeaderModal, setShowLeaderModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  // Sign out handler
  const handleSignOut = () => {
    localStorage.removeItem('rotaract_admin_session');
    navigate('/admin/login');
  };

  // ─────────────────────────────────────────────────────────────────
  // BLOG EDITOR STUDIO STATE
  // ─────────────────────────────────────────────────────────────────
  const [isBlogEditorOpen, setIsBlogEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  const authorOptions: AuthorOption[] = React.useMemo(() => {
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
    setArticles((prev) => [savedArticle, ...prev.filter((a) => a.id !== savedArticle.id)]);
    setIsBlogEditorOpen(false);
    setEditingArticle(null);

    if (isSupabaseConfigured) {
      await supabase.from('articles').upsert({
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
        sections: savedArticle.sections || []
      });
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (confirm('Are you sure you want to delete this article?')) {
      setArticles((prev) => prev.filter((a) => a.id !== id));
      if (isSupabaseConfigured) {
        await supabase.from('articles').delete().eq('id', id);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────
  // PROJECT FORM STATE
  // ─────────────────────────────────────────────────────────────────
  const [projectForm, setProjectForm] = useState({
    title: '',
    avenue: 'Club Service',
    category: 'Community Outreach',
    status: 'Ongoing',
    description: '',
    image: '/assets/projects/achieve-beyond.jpg',
    volunteers: '30+',
    photos: '12',
    date: 'Jun 2026'
  });

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    const newProj: AvenueProject = {
      id: `proj-${Date.now()}`,
      title: projectForm.title,
      avenue: projectForm.avenue,
      category: projectForm.category,
      status: projectForm.status as any,
      description: projectForm.description,
      image: projectForm.image,
      volunteers: projectForm.volunteers,
      photos: projectForm.photos,
      date: projectForm.date,
      year: '2026',
      likes: 0,
      collaboration: undefined
    };

    setProjects([newProj, ...projects]);
    setShowProjectModal(false);
  };

  // ─────────────────────────────────────────────────────────────────
  // LEADERSHIP FORM STATE
  // ─────────────────────────────────────────────────────────────────
  const [leaderForm, setLeaderForm] = useState({
    name: '',
    role: '',
    avenue: 'Club Service',
    quote: 'Service Above Self',
    bio: '',
    image: '/assets/leadership/directors/clubservicesdirector1.png'
  });

  const handleSaveLeader = (e: React.FormEvent) => {
    e.preventDefault();
    const newMember: LeadershipMember = {
      name: leaderForm.name,
      role: leaderForm.role,
      avenue: leaderForm.avenue,
      quote: leaderForm.quote,
      bio: leaderForm.bio,
      image: leaderForm.image
    };

    setLeadership([newMember, ...leadership]);
    setShowLeaderModal(false);
  };

  // ─────────────────────────────────────────────────────────────────
  // GALLERY FORM STATE
  // ─────────────────────────────────────────────────────────────────
  const [galleryForm, setGalleryForm] = useState({
    caption: '',
    event: 'General Meeting',
    avenue: 'Club Service',
    image: '/assets/gallery/1000198113.jpg.webp'
  });

  const handleSaveGallery = (e: React.FormEvent) => {
    e.preventDefault();
    const newPhoto: GalleryPhoto = {
      id: `photo-${Date.now()}`,
      caption: galleryForm.caption,
      event: galleryForm.event,
      avenue: galleryForm.avenue,
      album: 'Moments of Impact',
      year: '2026',
      date: 'May 2026',
      src: galleryForm.image,
      tags: [galleryForm.avenue, 'Fellowship'],
      views: 0
    };

    setGallery([newPhoto, ...gallery]);
    setShowGalleryModal(false);
  };

  return (
    <div className="flex min-h-screen bg-[#080506] text-white selection:bg-[#C5A047] selection:text-black">
      {/* ── SIDEBAR ──────────────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col justify-between border-r border-white/10 bg-[#0E0A10] p-6 lg:flex">
        <div>
          {/* Logo */}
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

          {/* Navigation Links */}
          <nav className="mt-8 space-y-1.5">
            {[
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'blogs', label: 'Blog & Journal', icon: BookOpen },
              { id: 'projects', label: 'Projects Catalog', icon: FolderHeart },
              { id: 'leadership', label: 'Leadership Board', icon: Users },
              { id: 'gallery', label: 'Gallery Media', icon: ImageIcon },
              { id: 'inquiries', label: 'Contact Messages', icon: Mail },
              { id: 'settings', label: 'Database & Sync', icon: Database }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as AdminTab)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-xs font-semibold uppercase tracking-wider transition ${
                  activeTab === id
                    ? 'bg-[#C5A047] text-black shadow-lg shadow-[#C5A047]/20 font-bold'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="border-t border-white/10 pt-4 space-y-2">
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
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0E0A10]/80 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="font-cormorant text-2xl font-light uppercase tracking-wider text-white">
              {activeTab === 'overview' && 'Executive Overview'}
              {activeTab === 'blogs' && 'Blog & Stories Manager'}
              {activeTab === 'projects' && 'Projects Catalog'}
              {activeTab === 'leadership' && 'Leadership & Board'}
              {activeTab === 'gallery' && 'Gallery Media Vault'}
              {activeTab === 'inquiries' && 'Contact Inquiries'}
              {activeTab === 'settings' && 'Database & Keys Setup'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Supabase status badge */}
            <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
              isSupabaseConfigured
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${isSupabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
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

        {/* Tab Body */}
        <main className="p-6 sm:p-10">
          {/* ──────────────── OVERVIEW TAB ───────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Metric Cards */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Published Blogs', value: articles.length, icon: BookOpen, tab: 'blogs' },
                  { label: 'Total Projects', value: projects.length, icon: FolderHeart, tab: 'projects' },
                  { label: 'Board Members', value: leadership.length, icon: Users, tab: 'leadership' },
                  { label: 'Gallery Moments', value: gallery.length, icon: ImageIcon, tab: 'gallery' }
                ].map(({ label, value, icon: Icon, tab }) => (
                  <button
                    key={label}
                    onClick={() => setActiveTab(tab as AdminTab)}
                    className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 p-6 text-left transition hover:border-[#C5A047]/50 hover:bg-white/10"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{label}</p>
                      <p className="mt-2 font-cormorant text-4xl font-light text-white">{value}</p>
                    </div>
                    <div className="rounded-2xl border border-[#C5A047]/30 bg-[#C5A047]/10 p-3 text-[#C5A047]">
                      <Icon className="h-6 w-6" />
                    </div>
                  </button>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="rounded-3xl border border-[#C5A047]/30 bg-[#120E15] p-8">
                <p className="font-grotesk text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                  Quick Actions
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={() => { setActiveTab('blogs'); openNewArticle(); }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F]"
                  >
                    <Plus className="h-4 w-4" /> Write New Blog Post
                  </button>
                  <button
                    onClick={() => { setActiveTab('projects'); setShowProjectModal(true); }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047]"
                  >
                    <Plus className="h-4 w-4" /> Add New Project
                  </button>
                  <button
                    onClick={() => { setActiveTab('gallery'); setShowGalleryModal(true); }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#C5A047]"
                  >
                    <Upload className="h-4 w-4" /> Upload Gallery Media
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
                    Write, edit, and publish dispatches for the Rotaract Gazette.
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

              {/* Table of Articles */}
              <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-[#120E15]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-white/5 uppercase tracking-wider text-white/50">
                    <tr>
                      <th className="p-4 pl-6">Title</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Author</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Views</th>
                      <th className="p-4 text-right pr-6">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {articles.map((item) => (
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
                        <td className="p-4 text-white/70">{item.author}</td>
                        <td className="p-4 text-white/50">{item.date}</td>
                        <td className="p-4 text-white/50">{item.popular}</td>
                        <td className="p-4 pr-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/blog/${item.id}`}
                              target="_blank"
                              className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-[#C5A047]"
                              title="Preview Article"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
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
                    ))}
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
                    Projects Archive
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Add new initiatives, update volunteer metrics, and showcase achievements.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowProjectModal(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Add Project
                </button>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] p-5 shadow-lg"
                  >
                    <img
                      src={proj.image}
                      alt={proj.title}
                      className="aspect-[16/10] w-full rounded-2xl object-cover"
                    />
                    <div className="mt-4 flex items-center justify-between text-xs font-bold uppercase text-[#C5A047]">
                      <span>{proj.avenue}</span>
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
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-white/50">
                      <span>{proj.volunteers} Volunteers</span>
                      <Link
                        to={`/projects/${proj.id}`}
                        target="_blank"
                        className="font-bold text-[#C5A047] hover:underline"
                      >
                        View Project →
                      </Link>
                    </div>
                  </div>
                ))}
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
                    Update names, official portraits, and quotes for the leadership roster.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLeaderModal(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Plus className="h-4 w-4" /> Add Board Member
                </button>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {leadership.map((member, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center rounded-3xl border border-white/10 bg-[#120E15] p-6 text-center"
                  >
                    <img
                      src={member.image}
                      alt={member.name}
                      className="h-24 w-24 rounded-full border-2 border-[#C5A047] object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/Logo-White-1.png';
                      }}
                    />
                    <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#C5A047]">
                      {member.role}
                    </p>
                    <h3 className="mt-1 font-cormorant text-xl font-light text-white">
                      {member.name}
                    </h3>
                    <p className="mt-2 text-xs italic text-white/60 line-clamp-2">
                      &ldquo;{member.quote}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ──────────────── GALLERY TAB ────────────────────────── */}
          {activeTab === 'gallery' && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider">
                    Gallery Media Vault
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Upload and manage high-resolution photos for events and avenues.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGalleryModal(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
                >
                  <Upload className="h-4 w-4" /> Upload Photos
                </button>
              </div>

              <div className="mt-8 grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
                {gallery.slice(0, 16).map((item, i) => (
                  <div
                    key={i}
                    className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10"
                  >
                    <img
                      src={item.src}
                      alt={item.caption}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent p-3 opacity-0 transition group-hover:opacity-100">
                      <p className="text-xs font-semibold text-white truncate">{item.event}</p>
                      <p className="text-[10px] text-[#C5A047]">{item.avenue}</p>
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
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">1</span>
                    <span>Create a project at <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-[#C5A047] underline">supabase.com</a></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">2</span>
                    <span>Go to <strong>SQL Editor</strong> in Supabase, open <code className="bg-black px-1.5 py-0.5 rounded text-[#C5A047]">supabase-schema.sql</code> from this project, and click <strong>Run</strong>.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C5A047] text-[10px] font-bold text-black">3</span>
                    <span>In your Vercel project settings (or local <code className="bg-black px-1.5 py-0.5 rounded text-[#C5A047]">.env</code>), add:
                      <div className="mt-2 rounded-xl bg-black/60 p-3 font-mono text-[11px] text-[#C5A047]">
                        VITE_SUPABASE_URL=https://your-project.supabase.co<br />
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
      {/* MODAL: ADD PROJECT                                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <h3 className="font-cormorant text-2xl font-light uppercase text-white">
              Add New Project
            </h3>
            <form onSubmit={handleSaveProject} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/70">Project Name *</label>
                <input
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  placeholder="e.g. Clean Oceans 2.0"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div>
                <label className="block uppercase text-white/70">Avenue</label>
                <select
                  value={projectForm.avenue}
                  onChange={(e) => setProjectForm({ ...projectForm, avenue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#120E15] p-3 text-white outline-none focus:border-[#C5A047]"
                >
                  <option>Club Service</option>
                  <option>Community Service</option>
                  <option>Professional Development</option>
                  <option>International Service</option>
                  <option>Finance</option>
                  <option>Public Relations</option>
                  <option>Sports & Recreational</option>
                  <option>Digital Services</option>
                </select>
              </div>

              <div>
                <label className="block uppercase text-white/70">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  placeholder="Project overview..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C5A047] px-5 py-2 font-bold uppercase text-black"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: ADD LEADERSHIP                                         */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showLeaderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <h3 className="font-cormorant text-2xl font-light uppercase text-white">
              Add Board Member
            </h3>
            <form onSubmit={handleSaveLeader} className="mt-6 space-y-4 text-xs">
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

              <div>
                <label className="block uppercase text-white/70">Signature Quote</label>
                <input
                  value={leaderForm.quote}
                  onChange={(e) => setLeaderForm({ ...leaderForm, quote: e.target.value })}
                  placeholder="“Leading with heart...”"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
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
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: ADD GALLERY PHOTO                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showGalleryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-4xl border border-[#C5A047]/40 bg-[#120E15] p-8 shadow-2xl">
            <h3 className="font-cormorant text-2xl font-light uppercase text-white">
              Add Photo to Gallery
            </h3>
            <form onSubmit={handleSaveGallery} className="mt-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/70">Photo URL *</label>
                <input
                  required
                  value={galleryForm.image}
                  onChange={(e) => setGalleryForm({ ...galleryForm, image: e.target.value })}
                  placeholder="/assets/gallery/IMG_8170.webp"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div>
                <label className="block uppercase text-white/70">Event Name</label>
                <input
                  value={galleryForm.event}
                  onChange={(e) => setGalleryForm({ ...galleryForm, event: e.target.value })}
                  placeholder="e.g. Installation Ceremony 2026"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div>
                <label className="block uppercase text-white/70">Avenue</label>
                <input
                  value={galleryForm.avenue}
                  onChange={(e) => setGalleryForm({ ...galleryForm, avenue: e.target.value })}
                  placeholder="e.g. Club Service"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white outline-none focus:border-[#C5A047]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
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
    </div>
  );
}
