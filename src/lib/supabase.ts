import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project.supabase.co'
);

// Initialize real Supabase client or a placeholder
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createClient('https://placeholder.supabase.co', 'placeholder-anon-key');

export const BACKEND_TABLES = [
  'articles',
  'projects',
  'gallery_albums',
  'gallery_photos',
  'gallery_videos',
  'leadership_members',
  'events',
  'testimonials',
  'collaborators',
  'avenue_overrides',
  'site_settings',
  'newsletter_subscribers',
  'contact_messages'
] as const;

export type BackendTableName = (typeof BACKEND_TABLES)[number];

export interface TableHealthStatus {
  table: BackendTableName;
  ok: boolean;
  count: number;
  error?: string;
}

export interface BackendHealth {
  configured: boolean;
  authenticated: boolean;
  userEmail: string | null;
  checkedAt: string;
  tables: TableHealthStatus[];
}

export async function checkSupabaseHealth(): Promise<BackendHealth> {
  const checkedAt = new Date().toLocaleTimeString();
  if (!isSupabaseConfigured) {
    return {
      configured: false,
      authenticated: false,
      userEmail: null,
      checkedAt,
      tables: BACKEND_TABLES.map((table) => ({
        table,
        ok: false,
        count: 0,
        error: 'Supabase env vars not set'
      }))
    };
  }

  let authenticated = false;
  let userEmail: string | null = null;
  try {
    const { data } = await supabase.auth.getSession();
    authenticated = Boolean(data.session);
    userEmail = data.session?.user?.email || null;
  } catch {
    authenticated = false;
  }

  const tables: TableHealthStatus[] = await Promise.all(
    BACKEND_TABLES.map(async (table) => {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
        if (error) {
          return { table, ok: false, count: 0, error: error.message };
        }
        return { table, ok: true, count: count ?? 0 };
      } catch (err) {
        return {
          table,
          ok: false,
          count: 0,
          error: err instanceof Error ? err.message : 'Query failed'
        };
      }
    })
  );

  return { configured: true, authenticated, userEmail, checkedAt, tables };
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Proceed with local session cleanup
    }
  }
  if (typeof window !== 'undefined') {
    localStorage.removeItem('rotaract_admin_session');
  }
}

export async function fetchSupabaseRows(table: string): Promise<Record<string, unknown>[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase.from(table).select('*');
  if (error) {
    console.error(`Supabase fetch failed for ${table}:`, error.message);
    return [];
  }

  return data || [];
}

export async function fetchSupabaseTable(table: string): Promise<Record<string, unknown>[] | null> {
  if (!isSupabaseConfigured) return null;

  const ordered = await supabase
    .from(table)
    .select('*')
    .order('created_at', { ascending: false });

  if (!ordered.error) {
    return ordered.data || [];
  }

  const fallback = await supabase.from(table).select('*');
  if (fallback.error) {
    console.error(`Supabase fetch failed for ${table}:`, fallback.error.message);
    return null;
  }

  return fallback.data || [];
}

/**
 * Converts an image File to a compressed base64 data URL so it persists
 * in localStorage when Supabase Storage is not configured.
 */
function fileToCompressedDataUrl(file: File, maxWidth = 1400, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Upload an image file to a Supabase Storage bucket.
 * Returns the public URL of the uploaded file (or a persistent compressed data URL in local mode).
 */
export async function uploadImage(file: File, bucket: string = 'media'): Promise<string> {
  if (!isSupabaseConfigured) {
    return fileToCompressedDataUrl(file);
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `${bucket}/${fileName}`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false
  });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
