-- 002_rls.sql
-- Row Level Security policies and non-recursive membership helpers

-- Safe UUID parser for storage path checks
create or replace function public.try_uuid(p_text text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p_text::uuid;
exception
  when others then
    return null;
end;
$$;

-- Non-recursive membership helpers (SECURITY DEFINER avoids infinite RLS recursion on members)
create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.members
    where room_id = p_room_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_room_host(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.members
    where room_id = p_room_id
      and user_id = auth.uid()
      and is_host = true
  );
$$;

create or replace function public.current_member_id(p_room_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.members
  where room_id = p_room_id
    and user_id = auth.uid()
  limit 1;
$$;

-- Enable RLS on all tables
alter table public.rooms enable row level security;
alter table public.members enable row level security;
alter table public.member_pins enable row level security;
alter table public.pin_recovery_attempts enable row level security;
alter table public.exclusions enable row level security;
alter table public.santa_assignments enable row level security;
alter table public.chits enable row level security;
alter table public.games enable row level security;
alter table public.scores enable row level security;
alter table public.photos enable row level security;

-- Strictly lock down private secret/rate-limit tables
revoke all on public.santa_assignments from anon, authenticated;
revoke all on public.member_pins from anon, authenticated;
revoke all on public.pin_recovery_attempts from anon, authenticated;

-- Explicit table, view, and helper grants (required on newer Supabase projects; RLS still enforces row access)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select, update on public.rooms to authenticated;
grant select, delete on public.members to authenticated;
grant select, insert, delete on public.exclusions to authenticated;
grant select on public.chits to authenticated;
grant select, insert, update, delete on public.games to authenticated;
grant select, insert, delete on public.scores to authenticated;
grant select on public.leaderboard to authenticated;
grant select, insert, delete on public.photos to authenticated;

grant execute on function public.try_uuid(text) to anon, authenticated;
grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.is_room_host(uuid) to authenticated;
grant execute on function public.current_member_id(uuid) to authenticated;

-- ROOMS
drop policy if exists "rooms_select_member" on public.rooms;
create policy "rooms_select_member"
  on public.rooms for select
  to authenticated
  using (public.is_room_member(id));

drop policy if exists "rooms_update_host" on public.rooms;
create policy "rooms_update_host"
  on public.rooms for update
  to authenticated
  using (public.is_room_host(id) and status <> 'closed')
  with check (public.is_room_host(id));

-- MEMBERS
drop policy if exists "members_select_room" on public.members;
create policy "members_select_room"
  on public.members for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "members_delete_host_lobby" on public.members;
create policy "members_delete_host_lobby"
  on public.members for delete
  to authenticated
  using (
    public.is_room_host(room_id)
    and is_host = false
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status = 'lobby'
    )
  );

-- EXCLUSIONS (host only; mutable only in lobby)
drop policy if exists "exclusions_select_host" on public.exclusions;
create policy "exclusions_select_host"
  on public.exclusions for select
  to authenticated
  using (public.is_room_host(room_id));

drop policy if exists "exclusions_insert_host_lobby" on public.exclusions;
create policy "exclusions_insert_host_lobby"
  on public.exclusions for insert
  to authenticated
  with check (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status = 'lobby'
    )
  );

drop policy if exists "exclusions_delete_host_lobby" on public.exclusions;
create policy "exclusions_delete_host_lobby"
  on public.exclusions for delete
  to authenticated
  using (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status = 'lobby'
    )
  );

-- CHITS (members can view chits; picking/creation/reset happen via RPC / Edge Function)
drop policy if exists "chits_select_member" on public.chits;
create policy "chits_select_member"
  on public.chits for select
  to authenticated
  using (public.is_room_member(room_id));

-- GAMES
drop policy if exists "games_select_member" on public.games;
create policy "games_select_member"
  on public.games for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "games_insert_host" on public.games;
create policy "games_insert_host"
  on public.games for insert
  to authenticated
  with check (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  );

drop policy if exists "games_update_host" on public.games;
create policy "games_update_host"
  on public.games for update
  to authenticated
  using (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  )
  with check (public.is_room_host(room_id));

drop policy if exists "games_delete_host" on public.games;
create policy "games_delete_host"
  on public.games for delete
  to authenticated
  using (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  );

-- SCORES
drop policy if exists "scores_select_member" on public.scores;
create policy "scores_select_member"
  on public.scores for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "scores_insert_allowed" on public.scores;
create policy "scores_insert_allowed"
  on public.scores for insert
  to authenticated
  with check (
    created_by = public.current_member_id(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id
        and r.status <> 'closed'
        and (public.is_room_host(room_id) or r.allow_all_scores = true)
    )
    and exists (
      select 1 from public.members m
      where m.id = member_id and m.room_id = scores.room_id
    )
    and exists (
      select 1 from public.games g
      where g.id = game_id and g.room_id = scores.room_id
    )
  );

drop policy if exists "scores_delete_host" on public.scores;
create policy "scores_delete_host"
  on public.scores for delete
  to authenticated
  using (
    public.is_room_host(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  );

-- PHOTOS
drop policy if exists "photos_select_member" on public.photos;
create policy "photos_select_member"
  on public.photos for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "photos_insert_member" on public.photos;
create policy "photos_insert_member"
  on public.photos for insert
  to authenticated
  with check (
    public.is_room_member(room_id)
    and member_id = public.current_member_id(room_id)
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  );

drop policy if exists "photos_delete_owner_or_host" on public.photos;
create policy "photos_delete_owner_or_host"
  on public.photos for delete
  to authenticated
  using (
    (
      member_id = public.current_member_id(room_id)
      or public.is_room_host(room_id)
    )
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status <> 'closed'
    )
  );

notify pgrst, 'reload schema';
