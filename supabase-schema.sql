-- ====================================================================
-- ROTARACT CLUB OF UCSC - SUPABASE DATABASE SCHEMA
-- Run this script in the Supabase SQL Editor (supabase.com -> Project -> SQL Editor)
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
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.projects add column if not exists visibility text default 'public';
alter table public.projects add column if not exists likes integer default 0;
alter table public.projects add column if not exists organising_team text;
alter table public.projects add column if not exists story_title text;
alter table public.projects add column if not exists story_paragraphs text[] default array[]::text[];
alter table public.projects add column if not exists objectives text[] default array[]::text[];
alter table public.projects add column if not exists gallery_album_id text;

-- 3. LEADERSHIP BOARD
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

-- 4. GALLERY PHOTOS
create table if not exists public.gallery_photos (
  id text primary key,
  image_url text not null,
  event_name text,
  avenue text,
  album text,
  year text,
  caption text,
  tags text[] default array[]::text[],
  views integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. CONTACT FORM INQUIRIES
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
alter table public.leadership_members enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.contact_messages enable row level security;

-- Public READ for Articles, Projects, Leadership, Gallery
create policy "Allow public read on articles" on public.articles for select using (true);
create policy "Allow public read on projects" on public.projects for select using (true);
create policy "Allow public read on leadership" on public.leadership_members for select using (true);
create policy "Allow public read on gallery" on public.gallery_photos for select using (true);

-- Authenticated WRITE for Articles, Projects, Leadership, Gallery
create policy "Allow authenticated write on articles" on public.articles for all using (auth.role() = 'authenticated');
create policy "Allow authenticated write on projects" on public.projects for all using (auth.role() = 'authenticated');
create policy "Allow authenticated write on leadership" on public.leadership_members for all using (auth.role() = 'authenticated');
create policy "Allow authenticated write on gallery" on public.gallery_photos for all using (auth.role() = 'authenticated');

-- Contact Messages: Anyone can SUBMIT; Only authenticated admin can READ
create policy "Allow public insert on contact_messages" on public.contact_messages for insert with check (true);
create policy "Allow authenticated select on contact_messages" on public.contact_messages for select using (auth.role() = 'authenticated');
create policy "Allow authenticated update on contact_messages" on public.contact_messages for update using (auth.role() = 'authenticated');
create policy "Allow authenticated delete on contact_messages" on public.contact_messages for delete using (auth.role() = 'authenticated');

-- ====================================================================
-- STORAGE BUCKETS SETUP
-- ====================================================================
insert into storage.buckets (id, name, public) 
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "Public Access to Media Bucket" on storage.objects for select using (bucket_id = 'media');
create policy "Authenticated upload to Media Bucket" on storage.objects for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');
create policy "Authenticated delete from Media Bucket" on storage.objects for delete using (bucket_id = 'media' and auth.role() = 'authenticated');
