import { useState } from 'react';
import { CalendarDays, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import type { EventItem } from '../../../lib/data';
import {
  AVENUES_LIST,
  AdminImageField,
  AdminModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS
} from '../AdminUI';

interface EventsTabProps {
  events: EventItem[];
  onSave: (ev: EventItem, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const emptyForm = {
  title: '',
  avenue: 'Community Service',
  subtitle: '',
  date: '30th November 2026',
  targetDate: '2026-11-30T18:00',
  location: 'UCSC Premises',
  image: '/assets/events/mind-matters-3.jpg'
};

export function EventsTab({ events, onSave, onDelete }: EventsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      avenue: ev.avenue,
      subtitle: ev.subtitle || '',
      date: ev.date,
      targetDate: ev.targetDate.slice(0, 16),
      location: ev.location,
      image: ev.image
    });
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingId || `ev-${Date.now()}`;
    const saved: EventItem = {
      id,
      title: form.title.trim(),
      avenue: form.avenue,
      subtitle: form.subtitle.trim() || undefined,
      date: form.date.trim(),
      targetDate: form.targetDate.length === 16 ? `${form.targetDate}:00` : form.targetDate,
      location: form.location.trim(),
      image: form.image.trim() || '/assets/events/mind-matters-3.jpg'
    };
    await onSave(saved, !editingId);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-cormorant text-3xl font-light uppercase tracking-wider text-white">
            Upcoming Events Timeline
          </h2>
          <p className="mt-1 text-xs text-white/50">
            Updates appear live in the Homepage timeline with animated Rotary wheel &amp; countdown timers.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[#C5A047] bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-transparent hover:text-[#C5A047]"
        >
          <Plus className="h-4 w-4" /> Add Event
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120E15] transition hover:border-[#C5A047]/45"
          >
            <div>
              <img
                src={ev.image}
                alt={ev.title}
                className="aspect-[4/3] w-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/Logo-White-1.png';
                }}
              />
              <div className="p-5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C5A047]">
                  {ev.avenue}
                </p>
                <h3 className="mt-1.5 font-cormorant text-2xl font-light uppercase text-white">
                  {ev.title}
                </h3>
                {ev.subtitle && <p className="mt-1 text-xs text-white/60">{ev.subtitle}</p>}
                <div className="mt-3 space-y-1 text-[11px] text-white/50">
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-[#C5A047]" /> {ev.date}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#C5A047]" /> {ev.location}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-1.5 border-t border-white/10 px-5 py-3">
              <button
                type="button"
                onClick={() => openEdit(ev)}
                className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-[#C5A047]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void onDelete(ev.id)}
                className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <AdminModal
          title={editingId ? 'Edit Upcoming Event' : 'Add Upcoming Event'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={submit} className="space-y-4">
            <AdminImageField
              label="Event Poster"
              aspect="aspect-[4/3]"
              value={form.image}
              onChange={(url) => setForm({ ...form, image: url })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Event Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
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
            </div>
            <div>
              <label className={LABEL_CLASS}>Subtitle</label>
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g. A Mental Health Initiative"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Display Date *</label>
                <input
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  placeholder="26th October 2026"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Countdown Target Date *</label>
                <input
                  required
                  type="datetime-local"
                  value={form.targetDate}
                  onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Location *</label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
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
                className="rounded-xl bg-[#C5A047] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
              >
                {editingId ? 'Update Event' : 'Save Event'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
