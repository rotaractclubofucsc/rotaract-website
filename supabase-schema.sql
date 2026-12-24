-- ====================================================================
-- ROTARACT CLUB OF UCSC - COMPLETE SUPABASE DATABASE SCHEMA
-- Run this script in the Supabase SQL Editor (supabase.com -> Project -> SQL Editor)
-- Safe to re-run: uses IF NOT EXISTS and DROP POLICY IF EXISTS.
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
  body text,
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
  visibility text default 'public', -- 'public' or 'private'
  sections jsonb default '[]'::jsonb,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.articles add column if not exists body text;
alter table public.articles add column if not exists visibility text default 'public';

-- 2. PROJECTS CATALOG
create table if not exists public.projects (
  id text primary key,
  name text not null,
  category text,
  avenue text not null,
  status text default 'Completed', -- 'Ongoing' or 'Completed'
  visibility text default 'public', -- 'public' or 'private'
  date text,
  year text,
  description text,
  image_url text not null,
  volunteers text,
  photos_count text,
  likes integer default 0,
  collaboration text,
  organising_team text,
  story_title text,
  story_paragraphs text[] default array[]::text[],
  objectives text[] default array[]::text[],
  gallery_album_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.projects add column if not exists visibility text default 'public';
alter table public.projects add column if not exists likes integer default 0;
alter table public.projects add column if not exists organising_team text;
alter table public.projects add column if not exists story_title text;
alter table public.projects add column if not exists story_paragraphs text[] default array[]::text[];
alter table public.projects add column if not exists objectives text[] default array[]::text[];
alter table public.projects add column if not exists gallery_album_id text;

-- 3. GALLERY ALBUMS
create table if not exists public.gallery_albums (
  id text primary key,
  title text not null,
  avenue text not null,
  date text,
  description text,
  image_url text not null,
  photos_count integer default 0,
  visibility text default 'public', -- 'public' or 'private'
  linked_project_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. GALLERY PHOTOS
create table if not exists public.gallery_photos (
  id text primary key,
  image_url text not null,
  event_name text,
  avenue text,
  album text,
  project text,
  date text,
  year text,
  caption text,
  photographer text default 'Rotaract Media',
  aspect text default 'landscape',
  tags text[] default array[]::text[],
  views integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gallery_photos add column if not exists project text;
alter table public.gallery_photos add column if not exists date text;
alter table public.gallery_photos add column if not exists photographer text default 'Rotaract Media';
alter table public.gallery_photos add column if not exists aspect text default 'landscape';

-- 5. LEADERSHIP BOARD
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
  facebook_url text,
  instagram_url text,
  order_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. UPCOMING EVENTS TIMELINE
create table if not exists public.events (
  id text primary key,
  title text not null,
  avenue text not null,
  subtitle text,
  date text not null,
  target_date text not null,
  location text not null,
  image_url text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. CONTACT FORM INQUIRIES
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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Public visitors can READ; Only authenticated club admins can WRITE
-- ====================================================================

alter table public.articles enable row level security;
alter table public.projects enable row level security;
alter table public.gallery_albums enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.leadership_members enable row level security;
alter table public.events enable row level security;
alter table public.contact_messages enable row level security;

-- Public READ
drop policy if exists "Allow public read on articles" on public.articles;
create policy "Allow public read on articles" on public.articles for select using (true);

drop policy if exists "Allow public read on projects" on public.projects;
create policy "Allow public read on projects" on public.projects for select using (true);

drop policy if exists "Allow public read on gallery_albums" on public.gallery_albums;
create policy "Allow public read on gallery_albums" on public.gallery_albums for select using (true);

drop policy if exists "Allow public read on gallery" on public.gallery_photos;
create policy "Allow public read on gallery" on public.gallery_photos for select using (true);

drop policy if exists "Allow public read on leadership" on public.leadership_members;
create policy "Allow public read on leadership" on public.leadership_members for select using (true);

drop policy if exists "Allow public read on events" on public.events;
create policy "Allow public read on events" on public.events for select using (true);

-- Authenticated WRITE
drop policy if exists "Allow authenticated write on articles" on public.articles;
create policy "Allow authenticated write on articles" on public.articles for all using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated write on projects" on public.projects;
create policy "Allow authenticated write on projects" on public.projects for all using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated write on gallery_albums" on public.gallery_albums;
create policy "Allow authenticated write on gallery_albums" on public.gallery_albums for all using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated write on gallery" on public.gallery_photos;
create policy "Allow authenticated write on gallery" on public.gallery_photos for all using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated write on leadership" on public.leadership_members;
create policy "Allow authenticated write on leadership" on public.leadership_members for all using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated write on events" on public.events;
create policy "Allow authenticated write on events" on public.events for all using (auth.role() = 'authenticated');

-- Contact Messages: Anyone can SUBMIT; Only authenticated admin can READ/UPDATE/DELETE
drop policy if exists "Allow public insert on contact_messages" on public.contact_messages;
create policy "Allow public insert on contact_messages" on public.contact_messages for insert with check (true);

drop policy if exists "Allow authenticated select on contact_messages" on public.contact_messages;
create policy "Allow authenticated select on contact_messages" on public.contact_messages for select using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated update on contact_messages" on public.contact_messages;
create policy "Allow authenticated update on contact_messages" on public.contact_messages for update using (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated delete on contact_messages" on public.contact_messages;
create policy "Allow authenticated delete on contact_messages" on public.contact_messages for delete using (auth.role() = 'authenticated');

-- ====================================================================
-- STORAGE BUCKETS SETUP
-- ====================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Public Access to Media Bucket" on storage.objects;
create policy "Public Access to Media Bucket" on storage.objects for select using (bucket_id = 'media');

drop policy if exists "Authenticated upload to Media Bucket" on storage.objects;
create policy "Authenticated upload to Media Bucket" on storage.objects for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "Authenticated delete from Media Bucket" on storage.objects;
create policy "Authenticated delete from Media Bucket" on storage.objects for delete using (bucket_id = 'media' and auth.role() = 'authenticated');
