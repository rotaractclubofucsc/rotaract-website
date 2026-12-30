import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Lock,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GalleryAlbum } from '../../../lib/galleryData';
import type { ProjectCatalogItem } from '../../../lib/impactData';
import {
  AVENUES_LIST,
  AdminImageField,
  AdminModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS
} from '../AdminUI';

interface ProjectsTabProps {
  projects: ProjectCatalogItem[];
  albums: GalleryAlbum[];
  onSave: (project: ProjectCatalogItem, isNew: boolean) => Promise<void>;
  onToggleVisibility: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onDelete: (id: string) => void;
}

const emptyForm = {
  title: '',
  avenue: 'Club Service',
  category: 'Community Aid',
  status: 'Completed' as 'Completed' | 'Ongoing',
  visibility: 'public' as 'public' | 'private',
  featured: false,
  date: 'May 2026',
  year: '2026',
  volunteers: 40,
  photos: 24,
  collaboration: '',
  organisingTeam: '',
  description: '',
  image: '/assets/projects/achieve-beyond.jpg',
  storyTitle: 'Purpose made tangible.',
  storyParagraphsText: '',
  objectivesText: '',
  galleryAlbumId: ''
};

export function ProjectsTab({
  projects,
  albums,
  onSave,
  onToggleVisibility,
  onToggleFeatured,
  onDelete
}: ProjectsTabProps) {
  const [query, setQuery] = useState('');
  const [avenueFilter, setAvenueFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchQ =
        !q || `${p.title} ${p.avenue} ${p.category} ${p.description}`.toLowerCase().includes(q);
      const matchAv = avenueFilter === 'All' || p.avenue === avenueFilter;
      return matchQ && matchAv;
    });
  }, [projects, query, avenueFilter]);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (proj: ProjectCatalogItem) => {
    setEditingId(proj.id);
    setForm({
      title: proj.title,
      avenue: proj.avenue,
      category: proj.category,
      status: proj.status,
      visibility: proj.visibility || 'public',
      featured: Boolean(proj.featured),
      date: proj.date,
      year: proj.year,
      volunteers: proj.volunteers,
      photos: proj.photos,
      collaboration: proj.collaboration || '',
      organisingTeam: proj.organisingTeam || `${proj.avenue} Avenue`,
      description: proj.description,
      image: proj.image,
      storyTitle: proj.storyTitle || 'Purpose made tangible.',
      storyParagraphsText: (proj.storyParagraphs || []).join('\n\n'),
      objectivesText: (proj.objectives || []).join('\n'),
      galleryAlbumId: proj.galleryAlbumId || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id =
        editingId ||
        form.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') ||
        `proj-${Date.now()}`;
      const existing = projects.find((p) => p.id === id);

      const saved: ProjectCatalogItem = {
        id,
        title: form.title.trim(),
        avenue: form.avenue,
        category: form.category.trim() || 'Community Aid',
        status: form.status,
        visibility: form.visibility,
        featured: form.featured,
        orderIndex: existing?.orderIndex ?? 0,
        date: form.date.trim(),
        year: form.year.trim() || '2026',
        volunteers: Number(form.volunteers) || 0,
        photos: Number(form.photos) || 0,
        likes: existing?.likes ?? 0,
        collaboration: form.collaboration.trim() || undefined,
        organisingTeam: form.organisingTeam.trim() || `${form.avenue} Avenue`,
        description: form.description.trim(),
        image: form.image.trim() || '/assets/projects/achieve-beyond.jpg',
        storyTitle: form.storyTitle.trim() || 'Purpose made tangible.',
        storyParagraphs: form.storyParagraphsText
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        objectives: form.objectivesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        galleryAlbumId: form.galleryAlbumId || undefined
      };
      await onSave(saved, !editingId);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Projects Catalog
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Updates appear live on the Projects page, Avenue pages, and Featured Home deck (★).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          <Plus className="h-4 w-4" /> Add Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#120E15] p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
          />
        </div>
        <select
          value={avenueFilter}
          onChange={(e) => setAvenueFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#16111B] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
        >
          <option value="All">All Avenues</option>
          {AVENUES_LIST.map((av) => (
            <option key={av} value={av}>
              {av}
            </option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((proj) => {
          const isPrivate = proj.visibility === 'private';
          return (
            <div
              key={proj.id}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] transition hover:border-[#C5A047]/45"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/50">
                  <img
                    src={proj.image}
                    alt={proj.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleFeatured(proj.id)}
                      title="Toggle featured on Homepage"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase backdrop-blur-md transition ${
                        proj.featured
                          ? 'bg-[#C5A047] text-black'
                          : 'bg-black/60 text-white/70 hover:text-[#E4CC7F]'
                      }`}
                    >
                      <Star className={`h-2.5 w-2.5 ${proj.featured ? 'fill-current' : ''}`} />
                      {proj.featured ? 'Home' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleVisibility(proj.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase backdrop-blur-md transition ${
                        isPrivate ? 'bg-amber-500/80 text-black' : 'bg-black/60 text-emerald-300'
                      }`}
                    >
                      {isPrivate ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                      {isPrivate ? 'Private' : 'Public'}
                    </button>
                  </div>
                </div>

                <div className="p-5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                    {proj.avenue} · {proj.status}
                  </p>
                  <h3 className="mt-1.5 font-cormorant text-2xl font-light text-white">
                    {proj.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/60">
                    {proj.description}
                  </p>
                  <p className="mt-3 font-mono text-[10px] text-white/40">
                    {proj.date} · {proj.volunteers} vols · {proj.photos} photos
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
                <span className="truncate font-mono text-[10px] text-white/40">
                  {proj.galleryAlbumId ? `Album linked` : 'Auto album match'}
                </span>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/projects/${proj.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-[#E4CC7F]"
                    title="View live"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(proj)}
                    className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#E4CC7F]"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(proj.id)}
                    className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <AdminModal
          title={editingId ? 'Edit Project' : 'Add New Project'}
          subtitle="Saved directly to your backend database and synced across Home, Projects & Avenue pages."
          maxWidth="max-w-2xl"
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <AdminImageField
              label="Cover Image"
              value={form.image}
              onChange={(url) => setForm({ ...form, image: url })}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Project Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Achieve Beyond 4.0"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Avenue *</label>
                <select
                  value={form.avenue}
                  onChange={(e) => setForm({ ...form, avenue: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {AVENUES_LIST.map((av) => (
                    <option key={av}>{av}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className={LABEL_CLASS}>Category</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'Completed' | 'Ongoing' })
                  }
                  className={SELECT_CLASS}
                >
                  <option value="Completed">Completed</option>
                  <option value="Ongoing">Ongoing</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Display Date</label>
                <input
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  placeholder="May 2026"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Year</label>
                <input
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  placeholder="2026"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Volunteers</label>
                <input
                  type="number"
                  value={form.volunteers}
                  onChange={(e) => setForm({ ...form, volunteers: Number(e.target.value) })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Photos Count</label>
                <input
                  type="number"
                  value={form.photos}
                  onChange={(e) => setForm({ ...form, photos: Number(e.target.value) })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Linked Gallery Album</label>
                <select
                  value={form.galleryAlbumId}
                  onChange={(e) => setForm({ ...form, galleryAlbumId: e.target.value })}
                  className={SELECT_CLASS}
                >
                  <option value="">Auto-match by avenue/name</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Organising Team</label>
                <input
                  value={form.organisingTeam}
                  onChange={(e) => setForm({ ...form, organisingTeam: e.target.value })}
                  placeholder="e.g. Professional Development Avenue"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Collaboration Partner</label>
                <input
                  value={form.collaboration}
                  onChange={(e) => setForm({ ...form, collaboration: e.target.value })}
                  placeholder="Optional partner club or org"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Short Description *</label>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Story Heading</label>
              <input
                value={form.storyTitle}
                onChange={(e) => setForm({ ...form, storyTitle: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Story Paragraphs (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={3}
                value={form.storyParagraphsText}
                onChange={(e) => setForm({ ...form, storyParagraphsText: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Key Objectives (one per line)</label>
              <textarea
                rows={3}
                value={form.objectivesText}
                onChange={(e) => setForm({ ...form, objectivesText: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 accent-[#C5A047]"
                />
                Feature on Homepage Latest Projects deck
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
                <input
                  type="checkbox"
                  checked={form.visibility === 'private'}
                  onChange={(e) =>
                    setForm({ ...form, visibility: e.target.checked ? 'private' : 'public' })
                  }
                  className="h-4 w-4 accent-[#C5A047]"
                />
                Keep Private (Draft)
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F] disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update Project' : 'Save Project'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
