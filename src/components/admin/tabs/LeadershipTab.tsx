import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Linkedin,
  Mail,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import type { LeadershipMember } from '../../../lib/leadershipData';
import {
  AVENUES_LIST,
  AdminImageField,
  AdminModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS
} from '../AdminUI';

interface LeadershipTabProps {
  leadership: LeadershipMember[];
  onSave: (member: LeadershipMember, editIdx: number | null) => Promise<void>;
  onMove: (idx: number, direction: -1 | 1) => Promise<void>;
  onDelete: (idx: number) => Promise<void>;
}

const emptyForm = {
  name: '',
  role: '',
  committee: 'directors' as 'exco' | 'directors',
  avenue: 'Club Service',
  quote: 'Service Above Self',
  bio: '',
  linkedin: '',
  email: '',
  image: '/assets/leadership/directors/clubservicesdirector1.webp'
};

export function LeadershipTab({ leadership, onSave, onMove, onDelete }: LeadershipTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const openNew = () => {
    setEditIdx(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (member: LeadershipMember, realIdx: number) => {
    setEditIdx(realIdx);
    setForm({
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
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const existing = editIdx !== null ? leadership[editIdx] : undefined;
      const saved: LeadershipMember = {
        id: existing?.id || `leader-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: form.name.trim(),
        role: form.role.trim(),
        committee: form.committee,
        avenue: form.committee === 'directors' ? form.avenue : undefined,
        quote: form.quote.trim(),
        bio: form.bio.trim(),
        linkedin: form.linkedin.trim() || undefined,
        email: form.email.trim() || undefined,
        image: form.image.trim() || '/assets/leadership/directors/clubservicesdirector1.webp',
        accent: existing?.accent || 'gold'
      };
      await onSave(saved, editIdx);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const groups = [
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
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Executive Board &amp; Directors
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Reorder members, update portraits, quotes, LinkedIn &amp; Email. Syncs live to Leadership &amp; Avenue pages.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          <Plus className="h-4 w-4" /> Add Member
        </button>
      </div>

      {groups.map(({ title, entries }) => (
        <div key={title}>
          <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-2">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#C5A047]">
              {title}
            </h3>
            <span className="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/50">
              {entries.length}
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {entries.map(({ member, realIdx }, pos) => (
              <div
                key={member.id || `${member.name}-${realIdx}`}
                className="group relative flex flex-col items-center rounded-3xl border border-white/10 bg-[#120E15] p-5 text-center transition hover:border-[#C5A047]/40"
              >
                <div className="absolute right-3 top-3 flex gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                  <button
                    type="button"
                    disabled={pos === 0}
                    onClick={() => void onMove(realIdx, -1)}
                    className="rounded-lg bg-white/10 p-1 text-white/70 hover:text-[#C5A047] disabled:opacity-25"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pos === entries.length - 1}
                    onClick={() => void onMove(realIdx, 1)}
                    className="rounded-lg bg-white/10 p-1 text-white/70 hover:text-[#C5A047] disabled:opacity-25"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(member, realIdx)}
                    className="rounded-lg bg-white/10 p-1 text-white/80 hover:text-[#C5A047]"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(realIdx)}
                    className="rounded-lg bg-white/10 p-1 text-red-400 hover:bg-red-500/20"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <img
                  src={member.image}
                  alt={member.name}
                  className="mt-4 h-24 w-24 rounded-full border-2 border-[#C5A047] object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.src = '/Logo-White-1.png';
                  }}
                />
                <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                  {member.avenue ? `${member.role} · ${member.avenue}` : member.role}
                </p>
                <h4 className="mt-1 font-cormorant text-xl font-light text-white">{member.name}</h4>
                <p className="mt-1.5 line-clamp-2 text-xs italic text-white/60">
                  &ldquo;{member.quote}&rdquo;
                </p>
                <div className="mt-4 flex items-center justify-center gap-2 border-t border-white/10 pt-3">
                  <span
                    title={member.linkedin || 'Using default LinkedIn link'}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                      member.linkedin
                        ? 'border-[#C5A047]/60 bg-[#C5A047]/15 text-[#C5A047]'
                        : 'border-white/15 bg-white/5 text-white/30'
                    }`}
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                  </span>
                  <span
                    title={member.email || 'Using default club email'}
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

      {modalOpen && (
        <AdminModal
          title={editIdx !== null ? 'Edit Board Member' : 'Add Board Member'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <AdminImageField
              label="Portrait Image"
              value={form.image}
              rounded
              onChange={(url) => setForm({ ...form, image: url })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Full Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Role / Designation *</label>
                <input
                  required
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Committee</label>
                <select
                  value={form.committee}
                  onChange={(e) =>
                    setForm({ ...form, committee: e.target.value as 'exco' | 'directors' })
                  }
                  className={SELECT_CLASS}
                >
                  <option value="exco">Executive Committee</option>
                  <option value="directors">Avenue Director</option>
                </select>
              </div>
              {form.committee === 'directors' && (
                <div>
                  <label className={LABEL_CLASS}>Avenue</label>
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
              )}
            </div>
            <div>
              <label className={LABEL_CLASS}>Signature Quote *</label>
              <input
                required
                value={form.quote}
                onChange={(e) => setForm({ ...form, quote: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>LinkedIn Profile URL</label>
                <input
                  type="text"
                  value={form.linkedin}
                  onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@rotaractucsc.org"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Short Bio (Optional · Blog Author Profile)</label>
              <textarea
                rows={2}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className={INPUT_CLASS}
              />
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
                {saving ? 'Saving...' : editIdx !== null ? 'Update Member' : 'Save Member'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
