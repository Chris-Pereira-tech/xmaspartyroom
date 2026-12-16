-- 001_schema.sql
-- Core schema for Xmas Room (tables, constraints, indexes, leaderboard view, Realtime)

create extension if not exists pgcrypto;

-- 1. Rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  venue text not null default '',
  event_at timestamptz not null,
  gift_budget text not null default '',
  status text not null default 'lobby',
  pass_phone_mode boolean not null default false,
  allow_all_scores boolean not null default false,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  constraint rooms_code_format check (
    char_length(code) = 6
    and code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'
  ),
  constraint rooms_name_valid check (
    name = btrim(name)
    and char_length(name) between 1 and 80
  ),
  constraint rooms_venue_valid check (
    venue = btrim(venue)
    and char_length(venue) <= 120
  ),
  constraint rooms_gift_budget_valid check (
    gift_budget = btrim(gift_budget)
    and char_length(gift_budget) <= 40
  ),
  constraint rooms_status_valid check (
    status in ('lobby', 'drawn', 'closed')
  )
);

-- 2. Members
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null,
  display_name text not null,
  is_host boolean not null default false,
  joined_at timestamptz not null default now(),
  constraint members_display_name_valid check (
    display_name = btrim(display_name)
    and char_length(display_name) between 1 and 30
  ),
  constraint members_room_display_name_key unique (room_id, display_name),
  constraint members_room_user_key unique (room_id, user_id)
);

create unique index if not exists members_room_display_name_lower_idx
  on public.members (room_id, lower(display_name));

create index if not exists members_user_id_idx
  on public.members (user_id);

-- 3. Member PIN Hashes (isolated from members so Realtime/SELECT never exposes hashes)
create table if not exists public.member_pins (
  member_id uuid primary key references public.members(id) on delete cascade,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

-- 4. PIN Recovery Rate-Limit Tracking
create table if not exists public.pin_recovery_attempts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  target_key text not null,
  failed_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now(),
  constraint pin_recovery_attempts_room_target_key unique (room_id, target_key)
);

-- 5. Secret Santa Exclusions
create table if not exists public.exclusions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  member_a uuid not null references public.members(id) on delete cascade,
  member_b uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint exclusions_distinct_members check (member_a <> member_b)
);

create unique index if not exists exclusions_pair_unique_idx
  on public.exclusions (room_id, least(member_a, member_b), greatest(member_a, member_b));

create or replace function public.validate_exclusion_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.members where id = new.member_a and room_id = new.room_id
  ) or not exists (
    select 1 from public.members where id = new.member_b and room_id = new.room_id
  ) then
    raise exception 'Excluded members must belong to the same room.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_exclusion_members on public.exclusions;
create trigger trg_validate_exclusion_members
  before insert or update on public.exclusions
  for each row execute function public.validate_exclusion_members();

-- 6. Secret Santa Assignments (strictly private; never directly readable by clients)
create table if not exists public.santa_assignments (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  giver_id uuid not null references public.members(id) on delete cascade,
  giftee_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint santa_no_self check (giver_id <> giftee_id),
  constraint santa_room_giver_key unique (room_id, giver_id),
  constraint santa_room_giftee_key unique (room_id, giftee_id)
);

-- 7. Folded Paper Chits (visual layer over pre-computed assignment)
create table if not exists public.chits (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  position integer not null check (position >= 0),
  picked_by uuid references public.members(id) on delete set null,
  picked_at timestamptz,
  constraint chits_room_position_key unique (room_id, position),
  constraint chits_room_picked_by_key unique (room_id, picked_by)
);

-- 8. Party Games
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint games_name_valid check (
    name = btrim(name)
    and char_length(name) between 1 and 60
  )
);

-- 9. Game Scores
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  points integer not null check (points between -10000 and 10000),
  note text not null default '',
  created_by uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint scores_note_valid check (
    note = btrim(note)
    and char_length(note) <= 140
  )
);

create index if not exists scores_room_created_idx
  on public.scores (room_id, created_at desc);

-- 10. Leaderboard View (respects caller RLS via security_invoker)
create or replace view public.leaderboard
with (security_invoker = true) as
select
  m.room_id,
  m.id as member_id,
  m.display_name,
  m.is_host,
  coalesce(sum(s.points), 0)::integer as total_points,
  rank() over (
    partition by m.room_id
    order by coalesce(sum(s.points), 0) desc, m.joined_at asc
  )::integer as rank
from public.members m
left join public.scores s
  on s.member_id = m.id
  and s.room_id = m.room_id
group by m.room_id, m.id, m.display_name, m.is_host, m.joined_at;

-- 11. Party Photos
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  storage_path text not null unique,
  thumb_path text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists photos_room_created_idx
  on public.photos (room_id, created_at desc);

create or replace function public.enforce_photo_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_count integer;
  v_room_count integer;
begin
  select count(*) into v_member_count
  from public.photos
  where room_id = new.room_id and member_id = new.member_id;

  if v_member_count >= 30 then
    raise exception 'Photo limit reached: each guest can upload up to 30 photos.';
  end if;

  select count(*) into v_room_count
  from public.photos
  where room_id = new.room_id;

  if v_room_count >= 200 then
    raise exception 'Album limit reached: each room supports up to 200 photos.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_photo_limits on public.photos;
create trigger trg_enforce_photo_limits
  before insert on public.photos
  for each row execute function public.enforce_photo_limits();

-- 12. Enable Realtime on room tables (idempotent)
do $$
declare
  v_table text;
begin
  foreach v_table in array array['rooms', 'members', 'chits', 'games', 'scores', 'photos'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    exception
      when duplicate_object then null;
      when undefined_object then null;
    end;
  end loop;
end;
$$;
