-- ============================================================================
-- Rain Movies — Supabase Postgres Schema (Bolt / Lovable / Supabase Ready)
-- Paste this directly into your Supabase SQL Editor and click Run.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Watchlist
create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  imdb_id text not null,
  media_type text not null check (media_type in ('movie', 'series')),
  title text not null,
  poster text,
  background text,
  year text,
  rating text,
  genres text[] default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, imdb_id)
);

create index if not exists idx_watchlist_user on public.watchlist (user_id, created_at desc);

alter table public.watchlist enable row level security;

create policy "Users manage own watchlist"
  on public.watchlist for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Watch History & Resume Progress
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  imdb_id text not null,
  media_type text not null check (media_type in ('movie', 'series')),
  season integer,
  episode integer,
  title text not null,
  episode_title text,
  poster text,
  background text,
  stream_url text,
  progress_seconds double precision not null default 0,
  duration_seconds double precision not null default 0,
  last_watched_at timestamptz not null default now(),
  unique (user_id, imdb_id)
);

create index if not exists idx_watch_history_user on public.watch_history (user_id, last_watched_at desc);

alter table public.watch_history enable row level security;

create policy "Users manage own watch history"
  on public.watch_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. User Settings (Torrentio Config + Languages + Optional Debrid Key)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  providers text[] not null default array[
    'yts','eztv','rarbg','1337x','thepiratebay','kickasstorrents','torrentgalaxy',
    'magnetdl','horriblesubs','nyaasi','tokyotosho','anidex','rutor','rutracker',
    'comando','bludv','micoleaodublado','mejorTorrent','wolfmax4k','cinecalidad'
  ],
  languages text[] not null default array['all'],
  quality_filters text[] not null default array['scr','cam','unknown'],
  sort_by text not null default 'qualityseeders',
  preferred_subtitle_lang text not null default 'eng',
  debrid_provider text not null default 'none'
    check (debrid_provider in ('none','realdebrid','torbox','alldebrid','premiumize','debridlink')),
  debrid_api_key text default '',
  tmdb_api_key text default '',
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "Users manage own settings"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
