-- ====================================================================
-- ROTARACT CLUB OF UCSC - COMPLETE SUPABASE BACKEND SCHEMA
-- 100% IDEMPOTENT: Safe to run on a fresh OR existing Supabase project.
-- Supabase Dashboard -> SQL Editor -> New Query -> Paste & Run
-- ====================================================================

-- 1. ARTICLES / BLOG POSTS
create table if not exists public.articles (
  id text primary key,
  title text not null,
  subtitle text,
  category text not null,
  tags text[] default array[]::text[],
  reading_time text default '5 min read',
  excerpt text,
  author_name text not null,
  author_role text,
  author_avatar text,
  author_bio text,
  published_date text,
  year text,
  image_url text not null,
  image_caption text,
  popular_views integer default 0,
  likes integer default 0,
  saves integer default 0,
  body text,
  visibility text default 'public',
  sections jsonb default '[]'::jsonb,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.articles add column if not exists body text;
alter table public.articles add column if not exists visibility text default 'public';
alter table public.articles add column if not exists saves integer default 0;

-- Atomic counter RPC so public visitors can safely increment/decrement
-- article reads, likes, and saves without needing broad UPDATE permissions.
create or replace function public.increment_article_stat(
  p_article_id text,
  p_field text,
  p_delta integer default 1
)
returns table (popular_views integer, likes integer, saves integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_delta integer := case when p_delta < 0 then -1 else 1 end;
begin
  if p_field = 'views' then
    return query
    update public.articles a
    set popular_views = greatest(0, coalesce(a.popular_views, 0) + v_delta)
    where a.id = p_article_id
    returning a.popular_views, a.likes, a.saves;
  elsif p_field = 'likes' then
    return query
    update public.articles a
    set likes = greatest(0, coalesce(a.likes, 0) + v_delta)
    where a.id = p_article_id
    returning a.popular_views, a.likes, a.saves;
  elsif p_field = 'saves' then
    return query
    update public.articles a
    set saves = greatest(0, coalesce(a.saves, 0) + v_delta)
    where a.id = p_article_id
    returning a.popular_views, a.likes, a.saves;
  else
    raise exception 'Invalid stat field: %', p_field;
  end if;
end;
$$;

grant execute on function public.increment_article_stat(text, text, integer) to anon, authenticated;

-- 2. PROJECTS CATALOG
create table if not exists public.projects (
  id text primary key,
  name text not null,
  category text,
  avenue text not null,
  status text default 'Completed',
  date text,
  year text,
  description text,
  image_url text not null,
  volunteers text,
  photos_count text,
  collaboration text,
  visibility text default 'public',
  likes integer default 0,
  organising_team text,
  story_title text,
  story_paragraphs text[] default array[]::text[],
  objectives text[] default array[]::text[],
  gallery_album_id text,
  featured boolean default false,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.projects add column if not exists visibility text default 'public';
alter table public.projects add column if not exists likes integer default 0;
alter table public.projects add column if not exists organising_team text;
alter table public.projects add column if not exists story_title text;
alter table public.projects add column if not exists story_paragraphs text[] default array[]::text[];
alter table public.projects add column if not exists objectives text[] default array[]::text[];
alter table public.projects add column if not exists gallery_album_id text;
alter table public.projects add column if not exists featured boolean default false;
alter table public.projects add column if not exists order_index integer default 0;

-- 3. GALLERY ALBUMS
create table if not exists public.gallery_albums (
  id text primary key,
  title text not null,
  date text,
  avenue text,
  photos_count integer default 0,
  description text,
  image_url text not null,
  visibility text default 'public',
  linked_project_id text,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. GALLERY PHOTOS
create table if not exists public.gallery_photos (
  id text primary key,
  image_url text not null,
  event_name text,
  avenue text,
  album text,
  date text,
  year text,
  project text,
  caption text,
  photographer text default 'Rotaract Media',
  aspect text default 'landscape',
  tags text[] default array[]::text[],
  views integer default 0,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gallery_photos add column if not exists date text;
alter table public.gallery_photos add column if not exists project text;
alter table public.gallery_photos add column if not exists photographer text default 'Rotaract Media';
alter table public.gallery_photos add column if not exists aspect text default 'landscape';
alter table public.gallery_photos add column if not exists order_index integer default 0;

-- 5. GALLERY VIDEO HIGHLIGHTS
create table if not exists public.gallery_videos (
  id text primary key,
  title text not null,
  duration text default '01:30',
  image_url text not null,
  youtube_id text not null,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. LEADERSHIP BOARD
create table if not exists public.leadership_members (
  id text primary key,
  name text not null,
  role text not null,
  avenue text,
  committee text default 'directors', -- 'exco' or 'directors'
  image_url text not null,
  quote text,
  bio text,
  linkedin_url text,
  email text,
  facebook_url text,
  instagram_url text,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.leadership_members add column if not exists email text;

-- 7. UPCOMING EVENTS TIMELINE
create table if not exists public.events (
  id text primary key,
  title text not null,
  avenue text not null,
  subtitle text,
  date_label text not null,
  target_date text not null,
  location text not null,
  image_url text not null,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. VOICES OF ROTARACT / TESTIMONIALS
create table if not exists public.testimonials (
  id text primary key,
  name text not null,
  role text not null,
  subtitle text,
  quote text not null,
  image_url text not null,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. COLLABORATORS / PARTNERS
create table if not exists public.collaborators (
  id text primary key,
  name text not null,
  detail text,
  logo_url text not null,
  logo_size text default 'md', -- 'sm' | 'md' | 'lg'
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. AVENUE OVERRIDES (Dynamic metrics & copy per avenue)
create table if not exists public.avenue_overrides (
  slug text primary key,
  tagline text,
  description text,
  long_description text,
  hero_image_url text,
  completed_projects integer default 0,
  volunteers integer default 0,
  hours integer default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. SITE SETTINGS (Key-value JSON store for stats, contact & social links)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. NEWSLETTER SUBSCRIBERS (Blog Gazette)
create table if not exists public.newsletter_subscribers (
  id uuid default gen_random_uuid() primary key,
  email text not null unique,
  source text default 'blog_gazette',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. CONTACT FORM INQUIRIES
create table if not exists public.contact_messages (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text not null,
  subject text,
  message text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES - IDEMPOTENT
-- Public visitors can READ content & SUBMIT forms;
-- Only authenticated club admins can WRITE/MANAGE content.
-- ====================================================================

alter table public.articles enable row level security;
alter table public.projects enable row level security;
alter table public.gallery_albums enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.gallery_videos enable row level security;
alter table public.leadership_members enable row level security;
alter table public.events enable row level security;
alter table public.testimonials enable row level security;
alter table public.collaborators enable row level security;
alter table public.avenue_overrides enable row level security;
alter table public.site_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;

-- Helper block: recreate read/write policies cleanly
drop policy if exists "Allow public read on articles" on public.articles;
drop policy if exists "Allow authenticated write on articles" on public.articles;
create policy "Allow public read on articles" on public.articles for select using (true);
create policy "Allow authenticated write on articles" on public.articles for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on projects" on public.projects;
drop policy if exists "Allow authenticated write on projects" on public.projects;
create policy "Allow public read on projects" on public.projects for select using (true);
create policy "Allow authenticated write on projects" on public.projects for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on gallery_albums" on public.gallery_albums;
drop policy if exists "Allow authenticated write on gallery_albums" on public.gallery_albums;
create policy "Allow public read on gallery_albums" on public.gallery_albums for select using (true);
create policy "Allow authenticated write on gallery_albums" on public.gallery_albums for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on gallery" on public.gallery_photos;
drop policy if exists "Allow authenticated write on gallery" on public.gallery_photos;
create policy "Allow public read on gallery" on public.gallery_photos for select using (true);
create policy "Allow authenticated write on gallery" on public.gallery_photos for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on gallery_videos" on public.gallery_videos;
drop policy if exists "Allow authenticated write on gallery_videos" on public.gallery_videos;
create policy "Allow public read on gallery_videos" on public.gallery_videos for select using (true);
create policy "Allow authenticated write on gallery_videos" on public.gallery_videos for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on leadership" on public.leadership_members;
drop policy if exists "Allow authenticated write on leadership" on public.leadership_members;
create policy "Allow public read on leadership" on public.leadership_members for select using (true);
create policy "Allow authenticated write on leadership" on public.leadership_members for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on events" on public.events;
drop policy if exists "Allow authenticated write on events" on public.events;
create policy "Allow public read on events" on public.events for select using (true);
create policy "Allow authenticated write on events" on public.events for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on testimonials" on public.testimonials;
drop policy if exists "Allow authenticated write on testimonials" on public.testimonials;
create policy "Allow public read on testimonials" on public.testimonials for select using (true);
create policy "Allow authenticated write on testimonials" on public.testimonials for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on collaborators" on public.collaborators;
drop policy if exists "Allow authenticated write on collaborators" on public.collaborators;
create policy "Allow public read on collaborators" on public.collaborators for select using (true);
create policy "Allow authenticated write on collaborators" on public.collaborators for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on avenue_overrides" on public.avenue_overrides;
drop policy if exists "Allow authenticated write on avenue_overrides" on public.avenue_overrides;
create policy "Allow public read on avenue_overrides" on public.avenue_overrides for select using (true);
create policy "Allow authenticated write on avenue_overrides" on public.avenue_overrides for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Allow public read on site_settings" on public.site_settings;
drop policy if exists "Allow authenticated write on site_settings" on public.site_settings;
create policy "Allow public read on site_settings" on public.site_settings for select using (true);
create policy "Allow authenticated write on site_settings" on public.site_settings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Newsletter Subscribers: Anyone can SUBSCRIBE; Only authenticated admin can READ/DELETE
drop policy if exists "Allow public insert on newsletter_subscribers" on public.newsletter_subscribers;
drop policy if exists "Allow authenticated select on newsletter_subscribers" on public.newsletter_subscribers;
drop policy if exists "Allow authenticated delete on newsletter_subscribers" on public.newsletter_subscribers;
create policy "Allow public insert on newsletter_subscribers" on public.newsletter_subscribers for insert with check (true);
create policy "Allow authenticated select on newsletter_subscribers" on public.newsletter_subscribers for select using (auth.role() = 'authenticated');
create policy "Allow authenticated delete on newsletter_subscribers" on public.newsletter_subscribers for delete using (auth.role() = 'authenticated');

-- Contact Messages: Anyone can SUBMIT; Only authenticated admin can READ/UPDATE/DELETE
drop policy if exists "Allow public insert on contact_messages" on public.contact_messages;
drop policy if exists "Allow authenticated select on contact_messages" on public.contact_messages;
drop policy if exists "Allow authenticated update on contact_messages" on public.contact_messages;
drop policy if exists "Allow authenticated delete on contact_messages" on public.contact_messages;
create policy "Allow public insert on contact_messages" on public.contact_messages for insert with check (true);
create policy "Allow authenticated select on contact_messages" on public.contact_messages for select using (auth.role() = 'authenticated');
create policy "Allow authenticated update on contact_messages" on public.contact_messages for update using (auth.role() = 'authenticated');
create policy "Allow authenticated delete on contact_messages" on public.contact_messages for delete using (auth.role() = 'authenticated');

-- ====================================================================
-- STORAGE BUCKET SETUP (media)
-- ====================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Public Access to Media Bucket" on storage.objects;
drop policy if exists "Authenticated upload to Media Bucket" on storage.objects;
drop policy if exists "Authenticated update to Media Bucket" on storage.objects;
drop policy if exists "Authenticated delete from Media Bucket" on storage.objects;

create policy "Public Access to Media Bucket" on storage.objects for select using (bucket_id = 'media');
create policy "Authenticated upload to Media Bucket" on storage.objects for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');
create policy "Authenticated update to Media Bucket" on storage.objects for update using (bucket_id = 'media' and auth.role() = 'authenticated');
create policy "Authenticated delete from Media Bucket" on storage.objects for delete using (bucket_id = 'media' and auth.role() = 'authenticated');
