import { useState } from 'react';
import {
  BarChart3,
  Compass,
  Handshake,
  Pencil,
  Plus,
  Quote,
  Save,
  Trash2
} from 'lucide-react';
import { AVENUE_DETAILS } from '../../../lib/impactData';
import type {
  AvenueOverride,
  CollaboratorItem,
  SiteSettings,
  TestimonialItem
} from '../../../lib/siteContentData';
import {
  AdminImageField,
  AdminModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS
} from '../AdminUI';

interface HomepageContentTabProps {
  settings: SiteSettings;
  testimonials: TestimonialItem[];
  collaborators: CollaboratorItem[];
  avenueOverrides: Record<string, AvenueOverride>;
  onSaveStats: (next: SiteSettings) => Promise<void>;
  onSaveTestimonial: (item: TestimonialItem, isNew: boolean) => Promise<void>;
  onDeleteTestimonial: (id: string) => Promise<void>;
  onSaveCollaborator: (item: CollaboratorItem, isNew: boolean) => Promise<void>;
  onDeleteCollaborator: (id: string) => Promise<void>;
  onSaveAvenue: (override: AvenueOverride) => Promise<void>;
}

export function HomepageContentTab({
  settings,
  testimonials,
  collaborators,
  avenueOverrides,
  onSaveStats,
  onSaveTestimonial,
  onDeleteTestimonial,
  onSaveCollaborator,
  onDeleteCollaborator,
  onSaveAvenue
}: HomepageContentTabProps) {
  const [subTab, setSubTab] = useState<'stats' | 'voices' | 'partners' | 'avenues'>('stats');

  // ── STATS ──
  const [homeStats, setHomeStats] = useState(settings.homepageStats);
  const [projMetrics, setProjMetrics] = useState(settings.projectsHeroMetrics);
  const [savingStats, setSavingStats] = useState(false);

  const submitStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStats(true);
    try {
      await onSaveStats({
        ...settings,
        homepageStats: homeStats,
        projectsHeroMetrics: projMetrics
      });
    } finally {
      setSavingStats(false);
    }
  };

  // ── TESTIMONIALS ──
  const [voiceModal, setVoiceModal] = useState(false);
  const [editingVoice, setEditingVoice] = useState<TestimonialItem | null>(null);
  const [voiceForm, setVoiceForm] = useState({
    name: '',
    role: '',
    subtitle: '',
    quote: '',
    image: '/assets/leadership/exco/president.webp'
  });

  const openNewVoice = () => {
    setEditingVoice(null);
    setVoiceForm({
      name: '',
      role: '',
      subtitle: '',
      quote: '',
      image: '/assets/leadership/exco/president.webp'
    });
    setVoiceModal(true);
  };

  const openEditVoice = (item: TestimonialItem) => {
    setEditingVoice(item);
    setVoiceForm({
      name: item.name,
      role: item.role,
      subtitle: item.subtitle || '',
      quote: item.quote,
      image: item.image
    });
    setVoiceModal(true);
  };

  const submitVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved: TestimonialItem = {
      id: editingVoice?.id || `test-${Date.now()}`,
      name: voiceForm.name.trim(),
      role: voiceForm.role.trim(),
      subtitle: voiceForm.subtitle.trim() || undefined,
      quote: voiceForm.quote.trim(),
      image: voiceForm.image.trim() || '/assets/leadership/exco/president.webp',
      orderIndex: editingVoice?.orderIndex ?? testimonials.length
    };
    await onSaveTestimonial(saved, !editingVoice);
    setVoiceModal(false);
  };

  // ── COLLABORATORS ──
  const [partnerModal, setPartnerModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<CollaboratorItem | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    name: '',
    detail: 'Rotaract Partner Club',
    logo: '/assets/collaborators/rotaract-matale.png',
    logoSize: 'md' as 'sm' | 'md' | 'lg'
  });

  const openNewPartner = () => {
    setEditingPartner(null);
    setPartnerForm({
      name: '',
      detail: 'Rotaract Partner Club',
      logo: '/assets/collaborators/rotaract-matale.png',
      logoSize: 'md'
    });
    setPartnerModal(true);
  };

  const openEditPartner = (item: CollaboratorItem) => {
    setEditingPartner(item);
    setPartnerForm({
      name: item.name,
      detail: item.detail,
      logo: item.logo,
      logoSize: item.logoSize
    });
    setPartnerModal(true);
  };

  const submitPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved: CollaboratorItem = {
      id: editingPartner?.id || `col-${Date.now()}`,
      name: partnerForm.name.trim(),
      detail: partnerForm.detail.trim(),
      logo: partnerForm.logo.trim(),
      logoSize: partnerForm.logoSize,
      orderIndex: editingPartner?.orderIndex ?? collaborators.length
    };
    await onSaveCollaborator(saved, !editingPartner);
    setPartnerModal(false);
  };

  // ── AVENUES ──
  const [editingAvenueSlug, setEditingAvenueSlug] = useState<string | null>(null);
  const [avenueForm, setAvenueForm] = useState<AvenueOverride>({ slug: '' });

  const openEditAvenue = (slug: string) => {
    const base = AVENUE_DETAILS.find((a) => a.slug === slug);
    const ov = avenueOverrides[slug];
    if (!base) return;
    setEditingAvenueSlug(slug);
    setAvenueForm({
      slug,
      tagline: ov?.tagline ?? base.tagline,
      description: ov?.description ?? base.description,
      longDescription: ov?.longDescription ?? base.longDescription ?? '',
      heroInkImage: ov?.heroInkImage ?? base.heroInkImage,
      completedProjects: ov?.completedProjects ?? base.completedProjects,
      volunteers: ov?.volunteers ?? base.volunteers ?? 0,
      hours: ov?.hours ?? base.hours ?? 0
    });
  };

  const submitAvenue = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveAvenue(avenueForm);
    setEditingAvenueSlug(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Home, Impact &amp; Avenues Content
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Update live homepage counters, Voices of Rotaract quotes, collaborator logos, and avenue metrics.
          </p>
        </div>

        {subTab === 'voices' && (
          <button
            type="button"
            onClick={openNewVoice}
            className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
          >
            <Plus className="h-4 w-4" /> Add Voice
          </button>
        )}
        {subTab === 'partners' && (
          <button
            type="button"
            onClick={openNewPartner}
            className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
          >
            <Plus className="h-4 w-4" /> Add Partner
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'stats' as const, label: 'Impact Stats', icon: BarChart3 },
          { id: 'voices' as const, label: `Voices (${testimonials.length})`, icon: Quote },
          { id: 'partners' as const, label: `Collaborators (${collaborators.length})`, icon: Handshake },
          { id: 'avenues' as const, label: '8 Avenues', icon: Compass }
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

      {/* ── IMPACT STATS ── */}
      {subTab === 'stats' && (
        <form onSubmit={submitStats} className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-[#120E15] p-6">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
              Homepage &ldquo;Our Impact&rdquo; Counters
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {homeStats.map((st, idx) => (
                <div key={idx} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <label className={LABEL_CLASS}>Label</label>
                  <input
                    value={st.label}
                    onChange={(e) =>
                      setHomeStats((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={LABEL_CLASS}>Value</label>
                      <input
                        type="number"
                        value={st.value}
                        onChange={(e) =>
                          setHomeStats((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: Number(e.target.value) } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Suffix</label>
                      <input
                        value={st.suffix || ''}
                        placeholder="+"
                        onChange={(e) =>
                          setHomeStats((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, suffix: e.target.value || undefined } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#120E15] p-6">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C5A047]">
              Projects Page Hero Metrics
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {projMetrics.map((m, idx) => (
                <div key={idx} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <label className={LABEL_CLASS}>Label</label>
                  <input
                    value={m.label}
                    onChange={(e) =>
                      setProjMetrics((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={LABEL_CLASS}>Number</label>
                      <input
                        type="number"
                        value={m.target}
                        onChange={(e) =>
                          setProjMetrics((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, target: Number(e.target.value) } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Suffix</label>
                      <input
                        value={m.suffix}
                        placeholder="+"
                        onChange={(e) =>
                          setProjMetrics((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, suffix: e.target.value } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingStats}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#C5A047] px-6 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingStats ? 'Saving...' : 'Save Impact Counters'}
            </button>
          </div>
        </form>
      )}

      {/* ── TESTIMONIALS / VOICES ── */}
      {subTab === 'voices' && (
        <div className="grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#120E15] p-6"
            >
              <div>
                <div className="flex items-center gap-3">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="h-12 w-12 rounded-full border border-[#C5A047] object-cover object-top"
                  />
                  <div>
                    <h4 className="font-cormorant text-xl font-light text-white">{t.name}</h4>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#C5A047]">
                      {t.role}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs italic leading-relaxed text-white/70">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex justify-end gap-1.5 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => openEditVoice(t)}
                  className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#C5A047]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteTestimonial(t.id)}
                  className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── COLLABORATORS ── */}
      {subTab === 'partners' && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collaborators.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#120E15] p-5"
            >
              <div>
                <div className="flex h-24 items-center justify-center rounded-2xl bg-[#ECECE8] p-4">
                  <img
                    src={c.logo}
                    alt={c.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <h4 className="mt-4 font-cormorant text-xl font-light text-white">{c.name}</h4>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#C5A047]">
                  {c.detail} · Size: {c.logoSize}
                </p>
              </div>
              <div className="mt-4 flex justify-end gap-1.5 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => openEditPartner(c)}
                  className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#C5A047]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteCollaborator(c.id)}
                  className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── 8 AVENUES ── */}
      {subTab === 'avenues' && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AVENUE_DETAILS.map((base) => {
            const ov = avenueOverrides[base.slug];
            return (
              <div
                key={base.slug}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] p-5"
              >
                <div>
                  <span className="font-mono text-[10px] font-bold text-[#C5A047]">
                    {base.number} / 08
                  </span>
                  <h4 className="mt-2 font-cormorant text-2xl font-light uppercase text-white">
                    {base.title}
                  </h4>
                  <p className="mt-1.5 line-clamp-2 text-xs italic text-white/55">
                    &ldquo;{ov?.tagline ?? base.tagline}&rdquo;
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center font-mono text-[10px]">
                    <div>
                      <p className="text-sm font-bold text-[#C5A047]">
                        {ov?.completedProjects ?? base.completedProjects}
                      </p>
                      <p className="text-white/40">Proj</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {ov?.volunteers ?? base.volunteers ?? 0}
                      </p>
                      <p className="text-white/40">Vols</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#C5A047]">
                        {ov?.hours ?? base.hours ?? 0}
                      </p>
                      <p className="text-white/40">Hrs</p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEditAvenue(base.slug)}
                  className="mt-4 w-full rounded-xl border border-white/15 bg-white/[0.03] py-2 text-[11px] font-semibold uppercase tracking-wider text-white/80 transition hover:border-[#C5A047] hover:text-[#E4CC7F]"
                >
                  Edit Metrics &amp; Copy
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: VOICE */}
      {voiceModal && (
        <AdminModal
          title={editingVoice ? 'Edit Voice Quote' : 'Add Voice Quote'}
          onClose={() => setVoiceModal(false)}
        >
          <form onSubmit={submitVoice} className="space-y-4">
            <AdminImageField
              label="Avatar Photo"
              rounded
              value={voiceForm.image}
              onChange={(url) => setVoiceForm({ ...voiceForm, image: url })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Name *</label>
                <input
                  required
                  value={voiceForm.name}
                  onChange={(e) => setVoiceForm({ ...voiceForm, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Role *</label>
                <input
                  required
                  value={voiceForm.role}
                  onChange={(e) => setVoiceForm({ ...voiceForm, role: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Quote *</label>
              <textarea
                required
                rows={4}
                value={voiceForm.quote}
                onChange={(e) => setVoiceForm({ ...voiceForm, quote: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setVoiceModal(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                {editingVoice ? 'Update Voice' : 'Save Voice'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* MODAL: COLLABORATOR */}
      {partnerModal && (
        <AdminModal
          title={editingPartner ? 'Edit Collaborator' : 'Add Collaborator'}
          onClose={() => setPartnerModal(false)}
        >
          <form onSubmit={submitPartner} className="space-y-4">
            <AdminImageField
              label="Partner Logo"
              value={partnerForm.logo}
              onChange={(url) => setPartnerForm({ ...partnerForm, logo: url })}
            />
            <div>
              <label className={LABEL_CLASS}>Organization Name *</label>
              <input
                required
                value={partnerForm.name}
                onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Partner Type</label>
                <input
                  value={partnerForm.detail}
                  onChange={(e) => setPartnerForm({ ...partnerForm, detail: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Logo Size</label>
                <select
                  value={partnerForm.logoSize}
                  onChange={(e) =>
                    setPartnerForm({
                      ...partnerForm,
                      logoSize: e.target.value as 'sm' | 'md' | 'lg'
                    })
                  }
                  className={SELECT_CLASS}
                >
                  <option value="sm">Compact</option>
                  <option value="md">Standard</option>
                  <option value="lg">Tall / Square Emblem</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setPartnerModal(false)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                {editingPartner ? 'Update Partner' : 'Save Partner'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* MODAL: AVENUE OVERRIDE */}
      {editingAvenueSlug && (
        <AdminModal
          title={`Edit ${AVENUE_DETAILS.find((a) => a.slug === editingAvenueSlug)?.title || 'Avenue'}`}
          onClose={() => setEditingAvenueSlug(null)}
        >
          <form onSubmit={submitAvenue} className="space-y-4">
            <AdminImageField
              label="Hero Ink Artwork"
              value={avenueForm.heroInkImage || ''}
              onChange={(url) => setAvenueForm({ ...avenueForm, heroInkImage: url })}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Completed Projects</label>
                <input
                  type="number"
                  value={avenueForm.completedProjects ?? 0}
                  onChange={(e) =>
                    setAvenueForm({ ...avenueForm, completedProjects: Number(e.target.value) })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Volunteers</label>
                <input
                  type="number"
                  value={avenueForm.volunteers ?? 0}
                  onChange={(e) =>
                    setAvenueForm({ ...avenueForm, volunteers: Number(e.target.value) })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Service Hours</label>
                <input
                  type="number"
                  value={avenueForm.hours ?? 0}
                  onChange={(e) => setAvenueForm({ ...avenueForm, hours: Number(e.target.value) })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Tagline</label>
              <input
                value={avenueForm.tagline || ''}
                onChange={(e) => setAvenueForm({ ...avenueForm, tagline: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Short Description</label>
              <textarea
                rows={2}
                value={avenueForm.description || ''}
                onChange={(e) => setAvenueForm({ ...avenueForm, description: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Full Description</label>
              <textarea
                rows={3}
                value={avenueForm.longDescription || ''}
                onChange={(e) => setAvenueForm({ ...avenueForm, longDescription: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setEditingAvenueSlug(null)}
                className="px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                Save Avenue
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
