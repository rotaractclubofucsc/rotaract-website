import { EVENTS, SPONSORS, STATS, TESTIMONIALS, type EventItem } from './data';
import { AVENUE_DETAILS, type AvenueDetail } from './impactData';
import { normalizeOptimizedAssetPath } from './optimizeImagePath';
import { isSupabaseConfigured, supabase } from './supabase';

/* ─────────────────────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────────────────────── */

export interface ImpactStatItem {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
}

export interface ProjectsHeroMetric {
  target: number;
  suffix: string;
  label: string;
  gold: boolean;
}

export interface SocialLinkItem {
  id: 'instagram' | 'facebook' | 'linkedin' | 'youtube';
  name: string;
  handle: string;
  href: string;
}

export interface SiteSettings {
  clubEmail: string;
  clubPhone: string;
  clubAddress: string;
  mapsUrl: string;
  tenureLabel: string;
  socials: SocialLinkItem[];
  homepageStats: ImpactStatItem[];
  projectsHeroMetrics: ProjectsHeroMetric[];
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  subtitle?: string;
  quote: string;
  image: string;
  orderIndex?: number;
}

export interface CollaboratorItem {
  id: string;
  name: string;
  detail: string;
  logo: string;
  logoSize: 'sm' | 'md' | 'lg';
  orderIndex?: number;
}

export interface AvenueOverride {
  slug: string;
  tagline?: string;
  description?: string;
  longDescription?: string;
  heroInkImage?: string;
  completedProjects?: number;
  volunteers?: number;
  hours?: number;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

/* ─────────────────────────────────────────────────────────────────────────
   Storage Keys & Defaults
───────────────────────────────────────────────────────────────────────── */

const KEYS = {
  events: 'rotaract_admin_events',
  testimonials: 'rotaract_admin_testimonials',
  collaborators: 'rotaract_admin_collaborators',
  avenues: 'rotaract_admin_avenues',
  settings: 'rotaract_admin_site_settings',
  subscribers: 'rotaract_admin_subscribers',
  inquiries: 'rotaract_admin_inquiries'
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  clubEmail: 'rotaractclubofucsc@gmail.com',
  clubPhone: '+94 11 234 5678',
  clubAddress: 'UCSC, 35 Reid Ave, Colombo 00700',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=University+of+Colombo+School+of+Computing',
  tenureLabel: '2025 / 26 Tenure',
  socials: [
    {
      id: 'instagram',
      name: 'Instagram',
      handle: '@rac_ucsc',
      href: 'https://www.instagram.com/rac_ucsc/'
    },
    {
      id: 'facebook',
      name: 'Facebook',
      handle: 'Rotaract UCSC',
      href: 'https://www.facebook.com/RotaractUCSC/'
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      handle: 'Rotaract UCSC',
      href: 'https://lk.linkedin.com/company/rotaractucsc'
    },
    {
      id: 'youtube',
      name: 'YouTube',
      handle: 'Rotaract UCSC',
      href: 'https://www.youtube.com/'
    }
  ],
  homepageStats: STATS.filter((s) => s.label !== 'Funds Raised').map((s) => ({
    label: s.label,
    value: s.value,
    prefix: s.prefix,
    suffix: s.suffix
  })),
  projectsHeroMetrics: [
    { target: 40, suffix: '', label: 'Total Projects', gold: true },
    { target: 34, suffix: '', label: 'Ongoing', gold: false },
    { target: 10, suffix: '', label: 'Collaborations', gold: true },
    { target: 450, suffix: '+', label: 'Volunteer Hours', gold: false }
  ]
};

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = TESTIMONIALS.map((t, i) => ({
  id: `test-${i + 1}`,
  name: t.name,
  role: t.role,
  subtitle: t.subtitle,
  quote: t.quote,
  image: normalizeOptimizedAssetPath(t.image),
  orderIndex: i
}));

export const DEFAULT_COLLABORATORS: CollaboratorItem[] = SPONSORS.map((s, i) => ({
  id: `col-${i + 1}`,
  name: s.name,
  detail: s.detail,
  logo: s.logo,
  logoSize: s.logoClass?.includes('h-24')
    ? 'lg'
    : s.logoClass?.includes('h-20')
      ? 'lg'
      : 'md',
  orderIndex: i
}));

export function logoSizeToClass(size?: 'sm' | 'md' | 'lg'): string {
  if (size === 'lg') return 'h-20 sm:h-24';
  if (size === 'sm') return 'h-12 sm:h-14';
  return 'h-14 sm:h-[72px]';
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T, eventName: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(eventName));
  } catch {
    // Ignore storage quota errors
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   1. EVENTS
───────────────────────────────────────────────────────────────────────── */

export function getEvents(): EventItem[] {
  const list = readLocal<EventItem[]>(KEYS.events, EVENTS);
  return Array.isArray(list) && list.length > 0 ? list : EVENTS;
}

export function setLocalEvents(list: EventItem[]): void {
  writeLocal(KEYS.events, list, 'rotaract_events_updated');
}

export async function fetchEventsFromSupabase(): Promise<EventItem[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('order_index', { ascending: true });
  if (error || !data || data.length === 0) return null;

  const mapped: EventItem[] = data.map((row) => ({
    id: String(row.id),
    title: String(row.title || ''),
    avenue: String(row.avenue || 'Club Services'),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    date: String(row.date_label || ''),
    targetDate: String(row.target_date || ''),
    location: String(row.location || ''),
    image: normalizeOptimizedAssetPath(String(row.image_url || ''))
  }));
  setLocalEvents(mapped);
  return mapped;
}

export async function upsertEventToSupabase(
  ev: EventItem,
  orderIndex = 0
): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('events').upsert({
    id: ev.id,
    title: ev.title,
    avenue: ev.avenue,
    subtitle: ev.subtitle || null,
    date_label: ev.date,
    target_date: ev.targetDate,
    location: ev.location,
    image_url: ev.image,
    order_index: orderIndex
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteEventFromSupabase(id: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('events').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   2. TESTIMONIALS (VOICES OF ROTARACT)
───────────────────────────────────────────────────────────────────────── */

export function getTestimonials(): TestimonialItem[] {
  const list = readLocal<TestimonialItem[]>(KEYS.testimonials, DEFAULT_TESTIMONIALS);
  if (!Array.isArray(list) || list.length === 0) return DEFAULT_TESTIMONIALS;
  return list.map((t, i) => ({
    ...t,
    id: t.id || `test-${i + 1}`,
    image: normalizeOptimizedAssetPath(t.image || '')
  }));
}

export function setLocalTestimonials(list: TestimonialItem[]): void {
  writeLocal(KEYS.testimonials, list, 'rotaract_testimonials_updated');
}

export async function fetchTestimonialsFromSupabase(): Promise<TestimonialItem[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .order('order_index', { ascending: true });
  if (error || !data || data.length === 0) return null;

  const mapped: TestimonialItem[] = data.map((row, idx) => ({
    id: String(row.id),
    name: String(row.name || ''),
    role: String(row.role || ''),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    quote: String(row.quote || ''),
    image: normalizeOptimizedAssetPath(String(row.image_url || '')),
    orderIndex: Number(row.order_index ?? idx)
  }));
  setLocalTestimonials(mapped);
  return mapped;
}

export async function upsertTestimonialToSupabase(
  item: TestimonialItem,
  orderIndex = 0
): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('testimonials').upsert({
    id: item.id,
    name: item.name,
    role: item.role,
    subtitle: item.subtitle || null,
    quote: item.quote,
    image_url: item.image,
    order_index: orderIndex
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteTestimonialFromSupabase(id: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('testimonials').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   3. COLLABORATORS / PARTNERS
───────────────────────────────────────────────────────────────────────── */

export function getCollaborators(): CollaboratorItem[] {
  const list = readLocal<CollaboratorItem[]>(KEYS.collaborators, DEFAULT_COLLABORATORS);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_COLLABORATORS;
}

export function setLocalCollaborators(list: CollaboratorItem[]): void {
  writeLocal(KEYS.collaborators, list, 'rotaract_collaborators_updated');
}

export async function fetchCollaboratorsFromSupabase(): Promise<CollaboratorItem[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('collaborators')
    .select('*')
    .order('order_index', { ascending: true });
  if (error || !data || data.length === 0) return null;

  const mapped: CollaboratorItem[] = data.map((row, idx) => ({
    id: String(row.id),
    name: String(row.name || ''),
    detail: String(row.detail || ''),
    logo: String(row.logo_url || ''),
    logoSize: row.logo_size === 'lg' ? 'lg' : row.logo_size === 'sm' ? 'sm' : 'md',
    orderIndex: Number(row.order_index ?? idx)
  }));
  setLocalCollaborators(mapped);
  return mapped;
}

export async function upsertCollaboratorToSupabase(
  item: CollaboratorItem,
  orderIndex = 0
): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('collaborators').upsert({
    id: item.id,
    name: item.name,
    detail: item.detail || null,
    logo_url: item.logo,
    logo_size: item.logoSize || 'md',
    order_index: orderIndex
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCollaboratorFromSupabase(id: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('collaborators').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   4. AVENUE OVERRIDES
───────────────────────────────────────────────────────────────────────── */

export function getAvenueOverrides(): Record<string, AvenueOverride> {
  const saved = readLocal<Record<string, AvenueOverride>>(KEYS.avenues, {});
  return saved && typeof saved === 'object' ? saved : {};
}

export function setLocalAvenueOverrides(map: Record<string, AvenueOverride>): void {
  writeLocal(KEYS.avenues, map, 'rotaract_avenues_updated');
}

export function getAvenueDetailsWithOverrides(): AvenueDetail[] {
  const overrides = getAvenueOverrides();
  return AVENUE_DETAILS.map((av) => {
    const ov = overrides[av.slug];
    if (!ov) return av;
    return {
      ...av,
      tagline: ov.tagline?.trim() ? ov.tagline : av.tagline,
      description: ov.description?.trim() ? ov.description : av.description,
      longDescription: ov.longDescription?.trim() ? ov.longDescription : av.longDescription,
      heroInkImage: ov.heroInkImage?.trim()
        ? normalizeOptimizedAssetPath(ov.heroInkImage)
        : av.heroInkImage,
      completedProjects:
        typeof ov.completedProjects === 'number' ? ov.completedProjects : av.completedProjects,
      volunteers: typeof ov.volunteers === 'number' ? ov.volunteers : av.volunteers,
      hours: typeof ov.hours === 'number' ? ov.hours : av.hours
    };
  });
}

export async function fetchAvenueOverridesFromSupabase(): Promise<
  Record<string, AvenueOverride> | null
> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.from('avenue_overrides').select('*');
  if (error || !data || data.length === 0) return null;

  const map: Record<string, AvenueOverride> = {};
  data.forEach((row) => {
    const slug = String(row.slug);
    map[slug] = {
      slug,
      tagline: row.tagline ? String(row.tagline) : undefined,
      description: row.description ? String(row.description) : undefined,
      longDescription: row.long_description ? String(row.long_description) : undefined,
      heroInkImage: row.hero_image_url
        ? normalizeOptimizedAssetPath(String(row.hero_image_url))
        : undefined,
      completedProjects:
        row.completed_projects !== null && row.completed_projects !== undefined
          ? Number(row.completed_projects)
          : undefined,
      volunteers:
        row.volunteers !== null && row.volunteers !== undefined
          ? Number(row.volunteers)
          : undefined,
      hours: row.hours !== null && row.hours !== undefined ? Number(row.hours) : undefined
    };
  });
  setLocalAvenueOverrides(map);
  return map;
}

export async function upsertAvenueOverrideToSupabase(ov: AvenueOverride): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('avenue_overrides').upsert({
    slug: ov.slug,
    tagline: ov.tagline || null,
    description: ov.description || null,
    long_description: ov.longDescription || null,
    hero_image_url: ov.heroInkImage || null,
    completed_projects: ov.completedProjects ?? 0,
    volunteers: ov.volunteers ?? 0,
    hours: ov.hours ?? 0,
    updated_at: new Date().toISOString()
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   5. SITE SETTINGS (Contact Info, Socials, Impact Stats, Projects Metrics)
───────────────────────────────────────────────────────────────────────── */

export function getSiteSettings(): SiteSettings {
  const saved = readLocal<Partial<SiteSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...saved,
    socials:
      Array.isArray(saved.socials) && saved.socials.length > 0
        ? saved.socials
        : DEFAULT_SITE_SETTINGS.socials,
    homepageStats:
      Array.isArray(saved.homepageStats) && saved.homepageStats.length > 0
        ? saved.homepageStats
        : DEFAULT_SITE_SETTINGS.homepageStats,
    projectsHeroMetrics:
      Array.isArray(saved.projectsHeroMetrics) && saved.projectsHeroMetrics.length > 0
        ? saved.projectsHeroMetrics
        : DEFAULT_SITE_SETTINGS.projectsHeroMetrics
  };
}

export function setLocalSiteSettings(settings: SiteSettings): void {
  writeLocal(KEYS.settings, settings, 'rotaract_site_settings_updated');
}

export async function fetchSiteSettingsFromSupabase(): Promise<SiteSettings | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.from('site_settings').select('*');
  if (error || !data || data.length === 0) return null;

  const current = getSiteSettings();
  let merged: SiteSettings = { ...current };
  data.forEach((row) => {
    const val = row.value as Record<string, unknown> | null;
    if (!val || typeof val !== 'object') return;
    if (row.key === 'club_contact') {
      merged = {
        ...merged,
        clubEmail: typeof val.clubEmail === 'string' ? val.clubEmail : merged.clubEmail,
        clubPhone: typeof val.clubPhone === 'string' ? val.clubPhone : merged.clubPhone,
        clubAddress: typeof val.clubAddress === 'string' ? val.clubAddress : merged.clubAddress,
        mapsUrl: typeof val.mapsUrl === 'string' ? val.mapsUrl : merged.mapsUrl,
        tenureLabel: typeof val.tenureLabel === 'string' ? val.tenureLabel : merged.tenureLabel,
        socials: Array.isArray(val.socials) ? (val.socials as SocialLinkItem[]) : merged.socials
      };
    } else if (row.key === 'impact_stats') {
      merged = {
        ...merged,
        homepageStats: Array.isArray(val.homepageStats)
          ? (val.homepageStats as ImpactStatItem[])
          : merged.homepageStats,
        projectsHeroMetrics: Array.isArray(val.projectsHeroMetrics)
          ? (val.projectsHeroMetrics as ProjectsHeroMetric[])
          : merged.projectsHeroMetrics
      };
    }
  });
  setLocalSiteSettings(merged);
  return merged;
}

export async function upsertSiteSettingToSupabase(
  key: 'club_contact' | 'impact_stats',
  value: Record<string, unknown>
): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('site_settings').upsert({
    key,
    value,
    updated_at: new Date().toISOString()
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   6. NEWSLETTER SUBSCRIBERS
───────────────────────────────────────────────────────────────────────── */

export function getLocalSubscribers(): NewsletterSubscriber[] {
  const list = readLocal<NewsletterSubscriber[]>(KEYS.subscribers, []);
  return Array.isArray(list) ? list : [];
}

export function setLocalSubscribers(list: NewsletterSubscriber[]): void {
  writeLocal(KEYS.subscribers, list, 'rotaract_subscribers_updated');
}

export async function subscribeNewsletter(
  rawEmail: string,
  source = 'blog_gazette'
): Promise<{ ok: boolean; alreadySubscribed?: boolean; error?: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const local = getLocalSubscribers();
  const existsLocal = local.some((s) => s.email.toLowerCase() === email);

  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email, source });
    if (error) {
      if (error.code === '23505' || /duplicate|unique/i.test(error.message)) {
        return { ok: true, alreadySubscribed: true };
      }
      return { ok: false, error: error.message };
    }
  } else if (existsLocal) {
    return { ok: true, alreadySubscribed: true };
  }

  if (!existsLocal) {
    setLocalSubscribers([
      { id: `sub-${Date.now()}`, email, source, createdAt: new Date().toISOString() },
      ...local
    ]);
  }
  return { ok: true };
}

export async function fetchSubscribersFromSupabase(): Promise<NewsletterSubscriber[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('newsletter_subscribers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return null;

  const mapped: NewsletterSubscriber[] = data.map((row) => ({
    id: String(row.id),
    email: String(row.email || ''),
    source: String(row.source || 'blog_gazette'),
    createdAt: String(row.created_at || '')
  }));
  setLocalSubscribers(mapped);
  return mapped;
}

export async function deleteSubscriberFromSupabase(id: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('newsletter_subscribers').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────────
   7. CONTACT INQUIRIES
───────────────────────────────────────────────────────────────────────── */

export function getLocalInquiries(): ContactInquiry[] {
  const list = readLocal<ContactInquiry[]>(KEYS.inquiries, []);
  return Array.isArray(list) ? list : [];
}

export function setLocalInquiries(list: ContactInquiry[]): void {
  writeLocal(KEYS.inquiries, list, 'rotaract_inquiries_updated');
}

export async function fetchContactMessagesFromSupabase(): Promise<ContactInquiry[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return null;

  const mapped: ContactInquiry[] = data.map((row) => ({
    id: String(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    subject: String(row.subject || 'General Inquiry'),
    message: String(row.message || ''),
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at || '')
  }));
  setLocalInquiries(mapped);
  return mapped;
}

export async function toggleContactMessageRead(id: string, nextRead: boolean): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase
    .from('contact_messages')
    .update({ is_read: nextRead })
    .eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteContactMessageFromSupabase(id: string): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
