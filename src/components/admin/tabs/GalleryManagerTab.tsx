import { useMemo, useState } from 'react';
import {
  Film,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Upload
} from 'lucide-react';
import {
  extractYoutubeId,
  type GalleryAlbum,
  type GalleryAspect,
  type GalleryPhoto,
  type GalleryVideo
} from '../../../lib/galleryData';
import type { ProjectCatalogItem } from '../../../lib/impactData';
import { uploadImage } from '../../../lib/supabase';
import {
  AVENUES_LIST,
  AdminImageField,
  AdminModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS
} from '../AdminUI';

interface GalleryManagerTabProps {
  albums: GalleryAlbum[];
  photos: GalleryPhoto[];
  videos: GalleryVideo[];
  projects: ProjectCatalogItem[];
  onSaveAlbum: (album: GalleryAlbum, isNew: boolean, oldTitle?: string) => Promise<void>;
  onToggleAlbumVisibility: (id: string) => Promise<void>;
  onDeleteAlbum: (album: GalleryAlbum) => Promise<void>;
  onAddPhotos: (photos: GalleryPhoto[]) => Promise<void>;
  onUpdatePhoto: (photo: GalleryPhoto) => Promise<void>;
  onDeletePhoto: (id: string) => Promise<void>;
  onSaveVideo: (video: GalleryVideo, isNew: boolean) => Promise<void>;
  onDeleteVideo: (id: string) => Promise<void>;
}

export function GalleryManagerTab({
  albums,
  photos,
  videos,
  projects,
  onSaveAlbum,
  onToggleAlbumVisibility,
  onDeleteAlbum,
  onAddPhotos,
  onUpdatePhoto,
  onDeletePhoto,
  onSaveVideo,
  onDeleteVideo
}: GalleryManagerTabProps) {
  const [subTab, setSubTab] = useState<'albums' | 'photos' | 'videos'>('albums');
  const [albumFilter, setAlbumFilter] = useState('all');

  // ── ALBUMS ──
  const [albumModal, setAlbumModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<GalleryAlbum | null>(null);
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
    setEditingAlbum(null);
    setAlbumForm({
      title: '',
      avenue: 'Club Service',
      date: 'May 2026',
      description: '',
      image: '/assets/gallery/IMG_8170.webp',
      visibility: 'public',
      linkedProjectId: ''
    });
    setAlbumModal(true);
  };

  const openEditAlbum = (album: GalleryAlbum) => {
    setEditingAlbum(album);
    setAlbumForm({
      title: album.title,
      avenue: album.avenue,
      date: album.date,
      description: album.description,
      image: album.image,
      visibility: album.visibility || 'public',
      linkedProjectId: album.linkedProjectId || ''
    });
    setAlbumModal(true);
  };

  const submitAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      editingAlbum?.id ||
      albumForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `album-${Date.now()}`;
    const photoCount = photos.filter(
      (p) => p.album.toLowerCase() === albumForm.title.trim().toLowerCase()
    ).length;

    const saved: GalleryAlbum = {
      id,
      title: albumForm.title.trim(),
      avenue: albumForm.avenue,
      date: albumForm.date.trim(),
      description: albumForm.description.trim(),
      image: albumForm.image.trim() || '/assets/gallery/IMG_8170.webp',
      photos: photoCount || editingAlbum?.photos || 0,
      visibility: albumForm.visibility,
      linkedProjectId: albumForm.linkedProjectId || undefined
    };
    await onSaveAlbum(saved, !editingAlbum, editingAlbum?.title);
    setAlbumModal(false);
  };

  // ── PHOTOS ──
  const [uploadModal, setUploadModal] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhoto | null>(null);
  const [photoForm, setPhotoForm] = useState({
    event: 'Club Event',
    caption: '',
    avenue: 'Club Service',
    album: albums[0]?.title || 'A New Chapter',
    project: '',
    date: 'May 2026',
    year: '2026',
    photographer: 'Rotaract Media',
    aspect: 'landscape' as GalleryAspect,
    image: '/assets/gallery/1000198113.jpg.webp',
    uploadedUrls: [] as string[]
  });

  const openBulkUpload = () => {
    setEditingPhoto(null);
    setPhotoForm({
      event: 'Club Event',
      caption: '',
      avenue: 'Club Service',
      album: albumFilter !== 'all' ? albumFilter : albums[0]?.title || 'A New Chapter',
      project: '',
      date: 'May 2026',
      year: '2026',
      photographer: 'Rotaract Media',
      aspect: 'landscape',
      image: '/assets/gallery/1000198113.jpg.webp',
      uploadedUrls: []
    });
    setUploadModal(true);
  };

  const openEditPhoto = (photo: GalleryPhoto) => {
    setEditingPhoto(photo);
    setPhotoForm({
      event: photo.event,
      caption: photo.caption,
      avenue: photo.avenue,
      album: photo.album,
      project: photo.project,
      date: photo.date,
      year: photo.year,
      photographer: photo.photographer,
      aspect: photo.aspect,
      image: photo.image,
      uploadedUrls: []
    });
    setUploadModal(true);
  };

  const handleMultiUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingFiles(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
          const url = await uploadImage(file, 'media');
          urls.push(url);
        }
      }
      setPhotoForm((prev) => ({
        ...prev,
        uploadedUrls: [...prev.uploadedUrls, ...urls],
        image: urls[0] || prev.image
      }));
    } finally {
      setUploadingFiles(false);
    }
  };

  const submitPhotos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPhoto) {
      const updated: GalleryPhoto = {
        ...editingPhoto,
        event: photoForm.event.trim() || 'Club Event',
        caption: photoForm.caption.trim() || photoForm.event.trim(),
        avenue: photoForm.avenue,
        album: photoForm.album,
        project: photoForm.project.trim() || photoForm.event.trim(),
        date: photoForm.date.trim(),
        year: photoForm.year.trim() || '2026',
        photographer: photoForm.photographer.trim() || 'Rotaract Media',
        aspect: photoForm.aspect,
        image: photoForm.image.trim() || editingPhoto.image,
        tags: [photoForm.avenue, 'Fellowship']
      };
      await onUpdatePhoto(updated);
      setUploadModal(false);
      return;
    }

    const targets =
      photoForm.uploadedUrls.length > 0 ? photoForm.uploadedUrls : [photoForm.image.trim()];
    const newPhotos: GalleryPhoto[] = targets.filter(Boolean).map((url, idx) => ({
      id: `gp-${Date.now()}-${idx}`,
      image: url,
      event: photoForm.event.trim() || 'Club Event',
      date: photoForm.date.trim() || 'May 2026',
      year: photoForm.year.trim() || '2026',
      avenue: photoForm.avenue,
      album: photoForm.album,
      project: photoForm.project.trim() || photoForm.event.trim() || 'Rotaract UCSC',
      tags: [photoForm.avenue, 'Fellowship'],
      caption: photoForm.caption.trim() || photoForm.event.trim() || 'Rotaract moment',
      photographer: photoForm.photographer.trim() || 'Rotaract Media',
      aspect: photoForm.aspect,
      views: 1,
      photoCount: 1
    }));
    if (newPhotos.length > 0) {
      await onAddPhotos(newPhotos);
    }
    setUploadModal(false);
  };

  // ── VIDEOS ──
  const [videoModal, setVideoModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<GalleryVideo | null>(null);
  const [videoForm, setVideoForm] = useState({
    title: '',
    duration: '01:30',
    image: '/assets/gallery/IMG_8170.webp',
    youtubeId: ''
  });

  const openNewVideo = () => {
    setEditingVideo(null);
    setVideoForm({
      title: '',
      duration: '01:30',
      image: '/assets/gallery/IMG_8170.webp',
      youtubeId: ''
    });
    setVideoModal(true);
  };

  const openEditVideo = (v: GalleryVideo) => {
    setEditingVideo(v);
    setVideoForm({
      title: v.title,
      duration: v.duration,
      image: v.image,
      youtubeId: v.youtubeId
    });
    setVideoModal(true);
  };

  const submitVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingVideo?.id || `vid-${Date.now()}`;
    const saved: GalleryVideo = {
      id,
      title: videoForm.title.trim(),
      duration: videoForm.duration.trim() || '01:30',
      image: videoForm.image.trim() || '/assets/gallery/IMG_8170.webp',
      youtubeId: extractYoutubeId(videoForm.youtubeId)
    };
    await onSaveVideo(saved, !editingVideo);
    setVideoModal(false);
  };

  const filteredPhotos = useMemo(() => {
    if (albumFilter === 'all') return photos;
    return photos.filter((p) => p.album === albumFilter);
  }, [photos, albumFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Gallery, Albums &amp; Video Reels
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Manage archival albums, bulk-upload photographs, edit captions/aspect ratios, and update YouTube reels.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {subTab === 'albums' && (
            <button
              type="button"
              onClick={openNewAlbum}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
            >
              <Plus className="h-4 w-4" /> New Album
            </button>
          )}
          {subTab === 'photos' && (
            <button
              type="button"
              onClick={openBulkUpload}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
            >
              <Upload className="h-4 w-4" /> Upload Photos
            </button>
          )}
          {subTab === 'videos' && (
            <button
              type="button"
              onClick={openNewVideo}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
            >
              <Plus className="h-4 w-4" /> Add Video Reel
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'albums' as const, label: `Albums (${albums.length})`, icon: FolderOpen },
          { id: 'photos' as const, label: `Photos Vault (${photos.length})`, icon: ImageIcon },
          { id: 'videos' as const, label: `Video Highlights (${videos.length})`, icon: Film }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition ${
              subTab === id
                ? 'bg-[#C5A047] text-black'
                : 'border border-white/10 bg-white/[0.03] text-white/65 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* ── ALBUMS ── */}
      {subTab === 'albums' && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => {
            const isPriv = album.visibility === 'private';
            const realCount = photos.filter(
              (p) => p.album.toLowerCase() === album.title.toLowerCase()
            ).length;
            return (
              <div
                key={album.id}
                className="group overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] transition hover:border-[#C5A047]/45"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-black/50">
                  <img
                    src={album.image}
                    alt={album.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <button
                    type="button"
                    onClick={() => void onToggleAlbumVisibility(album.id)}
                    className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase backdrop-blur-md ${
                      isPriv ? 'bg-amber-500/85 text-black' : 'bg-black/60 text-emerald-300'
                    }`}
                  >
                    {isPriv ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                    {isPriv ? 'Private' : 'Public'}
                  </button>
                </div>
                <div className="p-5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                    {album.avenue} · {album.date}
                  </p>
                  <h3 className="mt-1.5 font-cormorant text-2xl font-light text-white">
                    {album.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-white/60">{album.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAlbumFilter(album.title);
                        setSubTab('photos');
                      }}
                      className="font-mono text-[10px] uppercase tracking-wider text-[#E4CC7F] hover:underline"
                    >
                      {realCount} uploaded · View photos →
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditAlbum(album)}
                        className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#C5A047]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteAlbum(album)}
                        className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── PHOTOS VAULT ── */}
      {subTab === 'photos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAlbumFilter('all')}
              className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                albumFilter === 'all'
                  ? 'bg-[#C5A047] font-bold text-black'
                  : 'border border-white/10 bg-white/[0.03] text-white/65'
              }`}
            >
              All ({photos.length})
            </button>
            {albums.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAlbumFilter(a.title)}
                className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                  albumFilter === a.title
                    ? 'bg-[#C5A047] font-bold text-black'
                    : 'border border-white/10 bg-white/[0.03] text-white/65'
                }`}
              >
                {a.title}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredPhotos.map((photo) => (
              <div
                key={photo.id}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#120E15]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-black/50">
                  <img
                    src={photo.image}
                    alt={photo.caption}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute right-2 top-2 flex gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => openEditPhoto(photo)}
                      className="rounded-lg bg-black/70 p-1.5 text-white hover:text-[#C5A047]"
                      title="Edit photo"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeletePhoto(photo.id)}
                      className="rounded-lg bg-black/70 p-1.5 text-red-400 hover:bg-red-500/20"
                      title="Delete photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <p className="truncate font-mono text-[9px] font-bold uppercase tracking-wider text-[#C5A047]">
                    {photo.album} · {photo.aspect}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-white">{photo.event}</p>
                  <p className="truncate text-[10px] text-white/50">{photo.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── VIDEO HIGHLIGHTS ── */}
      {subTab === 'videos' && (
        <div className="grid gap-5 md:grid-cols-3">
          {videos.map((vid) => (
            <div
              key={vid.id}
              className="group overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] transition hover:border-[#C5A047]/45"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-black/50">
                <img
                  src={vid.image}
                  alt={vid.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] text-[#E4CC7F]">
                  {vid.duration}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-cormorant text-2xl font-light text-white">{vid.title}</h3>
                <p className="mt-1 font-mono text-[10px] text-white/45">YouTube ID: {vid.youtubeId}</p>
                <div className="mt-4 flex justify-end gap-1.5 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditVideo(vid)}
                    className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteVideo(vid.id)}
                    className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: ALBUM */}
      {albumModal && (
        <AdminModal
          title={editingAlbum ? 'Edit Gallery Album' : 'Create Gallery Album'}
          onClose={() => setAlbumModal(false)}
        >
          <form onSubmit={submitAlbum} className="space-y-4">
            <AdminImageField
              label="Album Cover"
              value={albumForm.image}
              onChange={(url) => setAlbumForm({ ...albumForm, image: url })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Album Title *</label>
                <input
                  required
                  value={albumForm.title}
                  onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Date Label</label>
                <input
                  value={albumForm.date}
                  onChange={(e) => setAlbumForm({ ...albumForm, date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Avenue</label>
                <select
                  value={albumForm.avenue}
                  onChange={(e) => setAlbumForm({ ...albumForm, avenue: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {AVENUES_LIST.map((av) => (
                    <option key={av}>{av}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Link to Project</label>
                <select
                  value={albumForm.linkedProjectId}
                  onChange={(e) => setAlbumForm({ ...albumForm, linkedProjectId: e.target.value })}
                  className={SELECT_CLASS}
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
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={2}
                value={albumForm.description}
                onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                checked={albumForm.visibility === 'private'}
                onChange={(e) =>
                  setAlbumForm({ ...albumForm, visibility: e.target.checked ? 'private' : 'public' })
                }
                className="h-4 w-4 accent-[#C5A047]"
              />
              Keep Album Private
            </label>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setAlbumModal(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                {editingAlbum ? 'Update Album' : 'Create Album'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* MODAL: UPLOAD / EDIT PHOTOS */}
      {uploadModal && (
        <AdminModal
          title={editingPhoto ? 'Edit Photograph' : 'Upload Photos to Vault'}
          onClose={() => setUploadModal(false)}
        >
          <form onSubmit={submitPhotos} className="space-y-4">
            {editingPhoto ? (
              <AdminImageField
                label="Photo"
                value={photoForm.image}
                onChange={(url) => setPhotoForm({ ...photoForm, image: url })}
              />
            ) : (
              <div>
                <label className={LABEL_CLASS}>Select Multiple Images</label>
                <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C5A047]/45 bg-[#C5A047]/5 px-4 py-6 text-center transition hover:bg-[#C5A047]/10">
                  {uploadingFiles ? (
                    <Loader2 className="h-6 w-6 animate-spin text-[#C5A047]" />
                  ) : (
                    <Upload className="h-6 w-6 text-[#C5A047]" />
                  )}
                  <span className="mt-2 text-xs font-semibold text-[#E4CC7F]">
                    {uploadingFiles
                      ? 'Uploading images...'
                      : photoForm.uploadedUrls.length > 0
                        ? `${photoForm.uploadedUrls.length} image(s) ready — click to add more`
                        : 'Click to select one or more photos'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleMultiUpload(e.target.files)}
                  />
                </label>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Event Name *</label>
                <input
                  required
                  value={photoForm.event}
                  onChange={(e) => setPhotoForm({ ...photoForm, event: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Album *</label>
                <select
                  value={photoForm.album}
                  onChange={(e) => setPhotoForm({ ...photoForm, album: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {albums.map((a) => (
                    <option key={a.id} value={a.title}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Avenue</label>
                <select
                  value={photoForm.avenue}
                  onChange={(e) => setPhotoForm({ ...photoForm, avenue: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {AVENUES_LIST.map((av) => (
                    <option key={av}>{av}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Aspect Ratio</label>
                <select
                  value={photoForm.aspect}
                  onChange={(e) =>
                    setPhotoForm({ ...photoForm, aspect: e.target.value as GalleryAspect })
                  }
                  className={SELECT_CLASS}
                >
                  <option value="landscape">Landscape</option>
                  <option value="portrait">Portrait</option>
                  <option value="square">Square</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Year</label>
                <input
                  value={photoForm.year}
                  onChange={(e) => setPhotoForm({ ...photoForm, year: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Date Label</label>
                <input
                  value={photoForm.date}
                  onChange={(e) => setPhotoForm({ ...photoForm, date: e.target.value })}
                  placeholder="May 18, 2026"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Photographer</label>
                <input
                  value={photoForm.photographer}
                  onChange={(e) => setPhotoForm({ ...photoForm, photographer: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Caption</label>
              <input
                value={photoForm.caption}
                onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setUploadModal(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingFiles}
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black disabled:opacity-50"
              >
                {editingPhoto ? 'Update Photo' : 'Add to Gallery'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* MODAL: VIDEO */}
      {videoModal && (
        <AdminModal
          title={editingVideo ? 'Edit Video Highlight' : 'Add Video Highlight'}
          onClose={() => setVideoModal(false)}
        >
          <form onSubmit={submitVideo} className="space-y-4">
            <AdminImageField
              label="Thumbnail Cover"
              value={videoForm.image}
              onChange={(url) => setVideoForm({ ...videoForm, image: url })}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Video Title *</label>
                <input
                  required
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Duration</label>
                <input
                  value={videoForm.duration}
                  onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
                  placeholder="01:42"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>YouTube URL or Video ID *</label>
              <input
                required
                value={videoForm.youtubeId}
                onChange={(e) => setVideoForm({ ...videoForm, youtubeId: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=... or dQw4w9WgXcQ"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setVideoModal(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                {editingVideo ? 'Update Video' : 'Add Video'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
