import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, Upload, X } from 'lucide-react';
import { uploadImage } from '../../lib/supabase';

export const AVENUES_LIST = [
  'Club Service',
  'Community Service',
  'Professional Development',
  'International Service',
  'Finance',
  'Public Relations',
  'Sports & Recreational Activities',
  'Digital Services'
] as const;

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export function AdminToast({
  toast,
  onDismiss
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const palette =
    toast.kind === 'error'
      ? 'border-red-500/40 bg-[#1B0B0F] text-red-200'
      : toast.kind === 'info'
        ? 'border-[#C5A047]/40 bg-[#16120B] text-[#E4CC7F]'
        : 'border-emerald-500/40 bg-[#0B1712] text-emerald-200';

  const Icon =
    toast.kind === 'error'
      ? AlertCircle
      : toast.kind === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div className="fixed bottom-6 right-6 z-[120] max-w-sm">
      <div
        role="status"
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs shadow-2xl backdrop-blur-xl ${palette}`}
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="flex-1 leading-relaxed">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="opacity-60 transition hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AdminModal({
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  onClose,
  children
}: {
  title: string;
  subtitle?: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-3xl border border-[#C5A047]/35 bg-[#120E15] p-6 shadow-2xl sm:p-8`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="font-cormorant text-2xl font-light uppercase tracking-wider text-white sm:text-3xl">
              {title}
            </h3>
            {subtitle && <p className="mt-1 text-xs text-white/50">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl border border-white/10 p-2 text-white/60 transition hover:border-[#C5A047]/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function AdminImageField({
  label,
  value,
  onChange,
  aspect = 'aspect-[16/10]',
  rounded = false,
  placeholder = '/assets/...'
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  aspect?: string;
  rounded?: boolean;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file, 'media');
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
        {label}
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          className={`relative shrink-0 overflow-hidden border border-white/15 bg-black/50 ${
            rounded ? 'h-20 w-20 rounded-full' : `${aspect} w-32 rounded-xl`
          }`}
        >
          {value ? (
            <img
              src={value}
              alt=""
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/Logo-White-1.png';
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] text-white/30">
              No image
            </div>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#C5A047]/45 bg-[#C5A047]/10 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black">
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" /> Upload File
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <span className="text-[10px] text-white/40">or paste image URL / path</span>
          </div>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none transition focus:border-[#C5A047]"
          />
          {error && <p className="text-[11px] text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder-white/30 outline-none transition focus:border-[#C5A047] focus:bg-white/[0.07]';

export const SELECT_CLASS =
  'mt-1.5 w-full rounded-xl border border-white/15 bg-[#16111B] px-3.5 py-2.5 text-xs text-white outline-none transition focus:border-[#C5A047]';

export const LABEL_CLASS =
  'block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65';
