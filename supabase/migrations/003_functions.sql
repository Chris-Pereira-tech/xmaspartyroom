-- 003_functions.sql
-- Security-definer RPCs for room creation, PIN-protected join/recovery, and Secret Santa

-- Minimal room preview by code (returns no venue, date, or member details)
create or replace function public.get_room_preview_by_code(p_code text)
returns table (
  id uuid,
  code text,
  name text,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
begin
  if char_length(v_code) <> 6 then
    return;
  end if;

  return query
  select r.id, r.code, r.name, r.status
  from public.rooms r
  where r.code = v_code
  limit 1;
end;
$$;

-- Create a room and register the caller as host with hashed 4-digit PIN
create or replace function public.create_room(
  p_name text,
  p_venue text,
  p_event_at timestamptz,
  p_gift_budget text,
  p_display_name text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_venue text := btrim(coalesce(p_venue, ''));
  v_budget text := btrim(coalesce(p_gift_budget, ''));
  v_display_name text := btrim(coalesce(p_display_name, ''));
  v_pin text := btrim(coalesce(p_pin, ''));
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
  v_i integer;
  v_attempt integer := 0;
  v_room_id uuid;
  v_member_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Anonymous session not ready. Please refresh and try again.');
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    return jsonb_build_object('ok', false, 'error', 'Party name must be between 1 and 80 characters.');
  end if;

  if char_length(v_venue) > 120 then
    return jsonb_build_object('ok', false, 'error', 'Venue must be 120 characters or fewer.');
  end if;

  if char_length(v_budget) > 40 then
    return jsonb_build_object('ok', false, 'error', 'Gift budget must be 40 characters or fewer.');
  end if;

  if p_event_at is null then
    return jsonb_build_object('ok', false, 'error', 'Please choose a party date and time.');
  end if;

  if char_length(v_display_name) < 1 or char_length(v_display_name) > 30 then
    return jsonb_build_object('ok', false, 'error', 'Display name must be between 1 and 30 characters.');
  end if;

  if v_pin !~ '^\d{4}$' then
    return jsonb_build_object('ok', false, 'error', 'PIN must be exactly 4 digits.');
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_bytes := gen_random_bytes(6);
    v_code := '';
    for v_i in 0..5 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_i) % 32) + 1, 1);
    end loop;

    begin
      insert into public.rooms (code, name, venue, event_at, gift_budget, created_by)
      values (v_code, v_name, v_venue, p_event_at, v_budget, v_uid)
      returning id into v_room_id;
      exit;
    exception
      when unique_violation then
        if v_attempt >= 12 then
          return jsonb_build_object('ok', false, 'error', 'Could not generate a unique room code. Please try again.');
        end if;
    end;
  end loop;

  insert into public.members (room_id, user_id, display_name, is_host)
  values (v_room_id, v_uid, v_display_name, true)
  returning id into v_member_id;

  insert into public.member_pins (member_id, pin_hash)
  values (v_member_id, crypt(v_pin, gen_salt('bf', 8)));

  return jsonb_build_object(
    'ok', true,
    'room_id', v_room_id,
    'code', v_code,
    'member_id', v_member_id
  );
end;
$$;

-- Join a room or recover an existing member slot using room code + display name + 4-digit PIN
-- Rate-limited: 5 wrong PIN attempts lock recovery for that member for 5 minutes.
create or replace function public.join_or_recover_room(
  p_code text,
  p_display_name text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_name text := btrim(coalesce(p_display_name, ''));
  v_pin text := btrim(coalesce(p_pin, ''));
  v_room public.rooms%rowtype;
  v_existing public.members%rowtype;
  v_caller_member public.members%rowtype;
  v_pin_hash text;
  v_target_key text;
  v_attempt public.pin_recovery_attempts%rowtype;
  v_new_failed integer;
  v_member_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Anonymous session not ready. Please refresh and try again.');
  end if;

  if v_code !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then
    return jsonb_build_object('ok', false, 'error', 'Enter a valid 6-character room code (no 0, O, 1, or I).');
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 30 then
    return jsonb_build_object('ok', false, 'error', 'Display name must be between 1 and 30 characters.');
  end if;

  if v_pin !~ '^\d{4}$' then
    return jsonb_build_object('ok', false, 'error', 'PIN must be exactly 4 digits.');
  end if;

  select * into v_room
  from public.rooms
  where code = v_code;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found. Double-check the 6-character code.');
  end if;

  -- Check if this display name already exists in the room (case-insensitive)
  select * into v_existing
  from public.members
  where room_id = v_room.id
    and lower(display_name) = lower(v_name)
  limit 1;

  if found then
    -- Recovery path
    v_target_key := 'name:' || lower(v_existing.display_name);

    select * into v_attempt
    from public.pin_recovery_attempts
    where room_id = v_room.id and target_key = v_target_key;

    if found and v_attempt.locked_until is not null and v_attempt.locked_until > now() then
      return jsonb_build_object(
        'ok', false,
        'error', 'Too many wrong PIN attempts for "' || v_existing.display_name || '". Please wait 5 minutes before trying again.'
      );
    end if;

    select pin_hash into v_pin_hash
    from public.member_pins
    where member_id = v_existing.id;

    if v_pin_hash is null or crypt(v_pin, v_pin_hash) <> v_pin_hash then
      v_new_failed := coalesce(v_attempt.failed_count, 0) + 1;
      if v_new_failed >= 5 then
        insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
        values (v_room.id, v_target_key, 0, now() + interval '5 minutes', now())
        on conflict (room_id, target_key) do update
          set failed_count = 0,
              locked_until = now() + interval '5 minutes',
              updated_at = now();

        return jsonb_build_object(
          'ok', false,
          'error', 'Too many wrong PIN attempts. Recovery for "' || v_existing.display_name || '" is locked for 5 minutes.'
        );
      else
        insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
        values (v_room.id, v_target_key, v_new_failed, null, now())
        on conflict (room_id, target_key) do update
          set failed_count = v_new_failed,
              locked_until = null,
              updated_at = now();

        return jsonb_build_object(
          'ok', false,
          'error', format('Incorrect PIN for "%s". %s %s left before a 5-minute lockout.', v_existing.display_name, 5 - v_new_failed, case when 5 - v_new_failed = 1 then 'try' else 'tries' end)
        );
      end if;
    end if;

    -- PIN matched: clear rate-limit record
    delete from public.pin_recovery_attempts
    where room_id = v_room.id and target_key = v_target_key;

    -- Check if current browser session already holds a different member row in this room
    select * into v_caller_member
    from public.members
    where room_id = v_room.id and user_id = v_uid and id <> v_existing.id
    limit 1;

    if found then
      return jsonb_build_object(
        'ok', false,
        'error', format('This browser is already joined as "%s". Open a private/incognito window to recover "%s".', v_caller_member.display_name, v_existing.display_name)
      );
    end if;

    update public.members
    set user_id = v_uid
    where id = v_existing.id;

    return jsonb_build_object(
      'ok', true,
      'recovered', true,
      'room_id', v_room.id,
      'code', v_room.code,
      'member_id', v_existing.id,
      'is_host', v_existing.is_host
    );
  end if;

  -- New guest join path
  select * into v_caller_member
  from public.members
  where room_id = v_room.id and user_id = v_uid
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'error', format('You already joined this room as "%s". Enter that exact name and PIN to reopen it.', v_caller_member.display_name)
    );
  end if;

  if v_room.status = 'closed' then
    return jsonb_build_object('ok', false, 'error', 'This room is closed and no longer accepting new guests.');
  end if;

  if v_room.status <> 'lobby' then
    return jsonb_build_object(
      'ok', false,
      'error', 'The Secret Santa draw has already started. Existing guests can enter their exact name and PIN to recover their spot.'
    );
  end if;

  insert into public.members (room_id, user_id, display_name, is_host)
  values (v_room.id, v_uid, v_name, false)
  returning id into v_member_id;

  insert into public.member_pins (member_id, pin_hash)
  values (v_member_id, crypt(v_pin, gen_salt('bf', 8)));

  return jsonb_build_object(
    'ok', true,
    'recovered', false,
    'room_id', v_room.id,
    'code', v_room.code,
    'member_id', v_member_id,
    'is_host', false
  );
end;
$$;

-- Pick a folded chit atomically for the signed-in caller
create or replace function public.pick_chit(p_chit_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_chit public.chits%rowtype;
  v_room public.rooms%rowtype;
  v_member public.members%rowtype;
  v_claimed_id uuid;
  v_giftee_name text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Session not ready. Please refresh.');
  end if;

  select * into v_chit from public.chits where id = p_chit_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'That chit could not be found.');
  end if;

  select * into v_room from public.rooms where id = v_chit.room_id;
  if not found or v_room.status <> 'drawn' then
    return jsonb_build_object('ok', false, 'error', 'Chit picking is not currently active for this room.');
  end if;

  select * into v_member
  from public.members
  where room_id = v_room.id and user_id = v_uid
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'You are not a member of this room.');
  end if;

  if exists (select 1 from public.chits where room_id = v_room.id and picked_by = v_member.id) then
    return jsonb_build_object('ok', false, 'error', 'You already picked your chit! Tap "Show my giftee" to view it.');
  end if;

  update public.chits
  set picked_by = v_member.id,
      picked_at = now()
  where id = p_chit_id
    and room_id = v_room.id
    and picked_by is null
  returning id into v_claimed_id;

  if v_claimed_id is null then
    return jsonb_build_object('ok', false, 'error', 'Someone just grabbed that chit! Pick another one.');
  end if;

  select m.display_name into v_giftee_name
  from public.santa_assignments sa
  join public.members m on m.id = sa.giftee_id
  where sa.room_id = v_room.id
    and sa.giver_id = v_member.id
  limit 1;

  if v_giftee_name is null then
    raise exception 'Secret Santa assignment missing for member %', v_member.id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'giftee_name', v_giftee_name,
    'gift_budget', v_room.gift_budget
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'You already picked a chit in this room.');
end;
$$;

-- Host-only "pass the phone" chit pick with member PIN verification + rate limiting
create or replace function public.pick_chit_for_member(
  p_chit_id uuid,
  p_member_id uuid,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_pin text := btrim(coalesce(p_pin, ''));
  v_chit public.chits%rowtype;
  v_room public.rooms%rowtype;
  v_member public.members%rowtype;
  v_pin_hash text;
  v_target_key text;
  v_attempt public.pin_recovery_attempts%rowtype;
  v_new_failed integer;
  v_claimed_id uuid;
  v_giftee_name text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Session not ready.');
  end if;

  if v_pin !~ '^\d{4}$' then
    return jsonb_build_object('ok', false, 'error', 'Enter the guest''s 4-digit PIN.');
  end if;

  select * into v_chit from public.chits where id = p_chit_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'That chit could not be found.');
  end if;

  select * into v_room from public.rooms where id = v_chit.room_id;
  if not found or v_room.status <> 'drawn' then
    return jsonb_build_object('ok', false, 'error', 'Chit picking is not currently active.');
  end if;

  if not v_room.pass_phone_mode then
    return jsonb_build_object('ok', false, 'error', 'Pass-the-phone mode is disabled for this room.');
  end if;

  if not public.is_room_host(v_room.id) then
    return jsonb_build_object('ok', false, 'error', 'Only the room host can run pass-the-phone picks.');
  end if;

  select * into v_member
  from public.members
  where id = p_member_id and room_id = v_room.id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Selected guest is not in this room.');
  end if;

  v_target_key := 'member:' || v_member.id::text;
  select * into v_attempt
  from public.pin_recovery_attempts
  where room_id = v_room.id and target_key = v_target_key;

  if found and v_attempt.locked_until is not null and v_attempt.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'Too many wrong PIN tries for this guest. Wait 5 minutes.');
  end if;

  select pin_hash into v_pin_hash from public.member_pins where member_id = v_member.id;
  if v_pin_hash is null or crypt(v_pin, v_pin_hash) <> v_pin_hash then
    v_new_failed := coalesce(v_attempt.failed_count, 0) + 1;
    if v_new_failed >= 5 then
      insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
      values (v_room.id, v_target_key, 0, now() + interval '5 minutes', now())
      on conflict (room_id, target_key) do update
        set failed_count = 0, locked_until = now() + interval '5 minutes', updated_at = now();
      return jsonb_build_object('ok', false, 'error', 'Too many wrong PIN tries. Locked for 5 minutes.');
    else
      insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
      values (v_room.id, v_target_key, v_new_failed, null, now())
      on conflict (room_id, target_key) do update
        set failed_count = v_new_failed, locked_until = null, updated_at = now();
      return jsonb_build_object('ok', false, 'error', format('Incorrect PIN. %s tries left.', 5 - v_new_failed));
    end if;
  end if;

  delete from public.pin_recovery_attempts where room_id = v_room.id and target_key = v_target_key;

  if exists (select 1 from public.chits where room_id = v_room.id and picked_by = v_member.id) then
    return jsonb_build_object('ok', false, 'error', format('%s already picked their chit!', v_member.display_name));
  end if;

  update public.chits
  set picked_by = v_member.id,
      picked_at = now()
  where id = p_chit_id
    and room_id = v_room.id
    and picked_by is null
  returning id into v_claimed_id;

  if v_claimed_id is null then
    return jsonb_build_object('ok', false, 'error', 'That chit was already picked. Choose another one.');
  end if;

  select m.display_name into v_giftee_name
  from public.santa_assignments sa
  join public.members m on m.id = sa.giftee_id
  where sa.room_id = v_room.id and sa.giver_id = v_member.id
  limit 1;

  return jsonb_build_object(
    'ok', true,
    'giftee_name', v_giftee_name,
    'gift_budget', v_room.gift_budget
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'This guest has already picked a chit.');
end;
$$;

-- Reveal caller's own giftee anytime after they have picked their chit
create or replace function public.reveal_my_giftee(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_member public.members%rowtype;
  v_giftee_name text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Session not ready.');
  end if;

  select * into v_room from public.rooms where id = p_room_id;
  if not found or v_room.status = 'lobby' then
    return jsonb_build_object('ok', false, 'error', 'The Secret Santa draw has not started yet.');
  end if;

  select * into v_member
  from public.members
  where room_id = p_room_id and user_id = v_uid
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'You are not a member of this room.');
  end if;

  if not exists (
    select 1 from public.chits
    where room_id = p_room_id and picked_by = v_member.id
  ) then
    return jsonb_build_object('ok', false, 'error', 'Pick a folded chit first to reveal your giftee!');
  end if;

  select m.display_name into v_giftee_name
  from public.santa_assignments sa
  join public.members m on m.id = sa.giftee_id
  where sa.room_id = p_room_id and sa.giver_id = v_member.id
  limit 1;

  if v_giftee_name is null then
    return jsonb_build_object('ok', false, 'error', 'Assignment not found.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'giftee_name', v_giftee_name,
    'gift_budget', v_room.gift_budget
  );
end;
$$;

-- Pass-the-phone re-reveal for a member who already picked
create or replace function public.reveal_member_giftee_pass_phone(
  p_room_id uuid,
  p_member_id uuid,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_pin text := btrim(coalesce(p_pin, ''));
  v_room public.rooms%rowtype;
  v_member public.members%rowtype;
  v_pin_hash text;
  v_target_key text;
  v_attempt public.pin_recovery_attempts%rowtype;
  v_new_failed integer;
  v_giftee_name text;
begin
  if v_pin !~ '^\d{4}$' then
    return jsonb_build_object('ok', false, 'error', 'Enter the guest''s 4-digit PIN.');
  end if;

  select * into v_room from public.rooms where id = p_room_id;
  if not found or v_room.status = 'lobby' then
    return jsonb_build_object('ok', false, 'error', 'Draw has not started yet.');
  end if;

  if not v_room.pass_phone_mode or not public.is_room_host(p_room_id) then
    return jsonb_build_object('ok', false, 'error', 'Pass-the-phone reveal requires host and pass-the-phone mode enabled.');
  end if;

  select * into v_member from public.members where id = p_member_id and room_id = p_room_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Guest not found in this room.');
  end if;

  v_target_key := 'member:' || v_member.id::text;
  select * into v_attempt from public.pin_recovery_attempts where room_id = p_room_id and target_key = v_target_key;
  if found and v_attempt.locked_until is not null and v_attempt.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'Too many wrong PIN tries. Wait 5 minutes.');
  end if;

  select pin_hash into v_pin_hash from public.member_pins where member_id = v_member.id;
  if v_pin_hash is null or crypt(v_pin, v_pin_hash) <> v_pin_hash then
    v_new_failed := coalesce(v_attempt.failed_count, 0) + 1;
    if v_new_failed >= 5 then
      insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
      values (p_room_id, v_target_key, 0, now() + interval '5 minutes', now())
      on conflict (room_id, target_key) do update
        set failed_count = 0, locked_until = now() + interval '5 minutes', updated_at = now();
      return jsonb_build_object('ok', false, 'error', 'Too many wrong PIN tries. Locked for 5 minutes.');
    else
      insert into public.pin_recovery_attempts (room_id, target_key, failed_count, locked_until, updated_at)
      values (p_room_id, v_target_key, v_new_failed, null, now())
      on conflict (room_id, target_key) do update
        set failed_count = v_new_failed, locked_until = null, updated_at = now();
      return jsonb_build_object('ok', false, 'error', format('Incorrect PIN. %s tries left.', 5 - v_new_failed));
    end if;
  end if;

  delete from public.pin_recovery_attempts where room_id = p_room_id and target_key = v_target_key;

  if not exists (select 1 from public.chits where room_id = p_room_id and picked_by = v_member.id) then
    return jsonb_build_object('ok', false, 'error', format('%s has not picked a chit yet.', v_member.display_name));
  end if;

  select m.display_name into v_giftee_name
  from public.santa_assignments sa
  join public.members m on m.id = sa.giftee_id
  where sa.room_id = p_room_id and sa.giver_id = v_member.id
  limit 1;

  return jsonb_build_object(
    'ok', true,
    'giftee_name', v_giftee_name,
    'gift_budget', v_room.gift_budget
  );
end;
$$;

-- Host-only reset draw (requires p_force = true if any guest has already picked)
create or replace function public.reset_draw(
  p_room_id uuid,
  p_force boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_picked_count integer;
begin
  if not public.is_room_host(p_room_id) then
    return jsonb_build_object('ok', false, 'error', 'Only the room host can reset the draw.');
  end if;

  select * into v_room from public.rooms where id = p_room_id;
  if not found or v_room.status <> 'drawn' then
    return jsonb_build_object('ok', false, 'error', 'There is no active draw to reset.');
  end if;

  select count(*) into v_picked_count
  from public.chits
  where room_id = p_room_id and picked_by is not null;

  if v_picked_count > 0 and not coalesce(p_force, false) then
    return jsonb_build_object(
      'ok', false,
      'needs_confirm', true,
      'picked_count', v_picked_count,
      'error', format('%s guest(s) have already picked. Confirm to wipe all picks and assignments.', v_picked_count)
    );
  end if;

  delete from public.chits where room_id = p_room_id;
  delete from public.santa_assignments where room_id = p_room_id;
  update public.rooms set status = 'lobby' where id = p_room_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- Grant execute permissions on public RPCs to authenticated users
grant execute on function public.get_room_preview_by_code(text) to anon, authenticated;
grant execute on function public.create_room(text, text, timestamptz, text, text, text) to authenticated;
grant execute on function public.join_or_recover_room(text, text, text) to authenticated;
grant execute on function public.pick_chit(uuid) to authenticated;
grant execute on function public.pick_chit_for_member(uuid, uuid, text) to authenticated;
grant execute on function public.reveal_my_giftee(uuid) to authenticated;
grant execute on function public.reveal_member_giftee_pass_phone(uuid, uuid, text) to authenticated;
grant execute on function public.reset_draw(uuid, boolean) to authenticated;

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
