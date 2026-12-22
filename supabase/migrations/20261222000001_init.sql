-- Zeno Podcast to Radio: turn a podcast's RSS feed into a 24/7 radio station.
-- A station is a Zeno station whose AutoDJ plays the feed's episodes on shuffle.
-- The app creates stations; the radio-worker Edge Function uploads their tracks.
-- Clients only READ through RLS. Every write goes through the server (service
-- role) after an ownership check, so rows stay in step with Zeno.

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- stations
create table public.radio_stations (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references auth.users (id) on delete cascade,
  rss_url           text not null,
  title             text not null,
  description       text not null default '',
  cover_url         text,
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  zeno_station_key  text not null unique,
  stream_url        text,
  page_url          text,
  max_tracks        integer check (max_tracks >= 0),
  feed_synced_at    timestamptz,
  -- Fake station from `npm run seed`: exists only here, never in Zeno.
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index radio_stations_owner_id_idx on public.radio_stations (owner_id);

alter table public.radio_stations enable row level security;

create policy "radio_stations: owner reads" on public.radio_stations
  for select to authenticated using (owner_id = (select auth.uid()));

create trigger radio_stations_touch before update on public.radio_stations
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- tracks
create type public.radio_track_status as enum (
  'queued',      -- waiting to be sent to the station's AutoDJ
  'uploading',   -- audio is being streamed to Zeno
  'processing',  -- Zeno is processing it (AutoDJ upload task)
  'on_air',      -- in the AutoDJ playlist
  'failed'
);

create table public.radio_tracks (
  id              uuid primary key default gen_random_uuid(),
  station_id      uuid not null references public.radio_stations (id) on delete cascade,
  source_guid     text not null, -- the RSS item's guid
  title           text not null,
  audio_url       text,
  status          public.radio_track_status not null default 'queued',
  zeno_task_id    text,
  zeno_track_ref  text,
  error           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (station_id, source_guid)
);

create index radio_tracks_station_id_idx on public.radio_tracks (station_id, created_at desc);
create index radio_tracks_pending_idx on public.radio_tracks (status)
  where status in ('queued', 'uploading', 'processing');

alter table public.radio_tracks enable row level security;

create policy "radio_tracks: owner reads" on public.radio_tracks
  for select to authenticated using (
    exists (
      select 1 from public.radio_stations s
      where s.id = radio_tracks.station_id and s.owner_id = (select auth.uid())
    )
  );

create trigger radio_tracks_touch before update on public.radio_tracks
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- access
grant select on public.radio_stations, public.radio_tracks to authenticated;
grant all on public.radio_stations, public.radio_tracks to service_role;

-- ---------------------------------------------------------------- demo data
-- Demo stations have nothing in Zeno, so their tracks must never reach the
-- worker's queue: they are "on air" at once.
create function app_private.radio_demo_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('queued', 'uploading', 'processing')
     and exists (select 1 from public.radio_stations s where s.id = new.station_id and s.is_demo)
  then
    new.status := 'on_air';
    new.zeno_task_id := null;
    new.zeno_track_ref := coalesce(new.zeno_track_ref, 'demo-' || new.id::text);
    new.error := null;
  end if;
  return new;
end;
$$;

revoke execute on function app_private.radio_demo_guard() from public, anon, authenticated;

create trigger radio_tracks_demo_guard
  before insert or update of status on public.radio_tracks
  for each row execute function app_private.radio_demo_guard();
