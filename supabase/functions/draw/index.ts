import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ExclusionPair {
  member_a: string;
  member_b: string;
}

function cryptoRandomInt(maxExclusive: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % maxExclusive;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildSecretSantaDraw(
  memberIds: readonly string[],
  exclusions: readonly ExclusionPair[]
): Array<{ giver_id: string; giftee_id: string }> | null {
  const n = memberIds.length;
  if (n < 3) return null;

  const forbidden = new Map<string, Set<string>>();
  for (const id of memberIds) {
    forbidden.set(id, new Set([id]));
  }
  for (const ex of exclusions) {
    forbidden.get(ex.member_a)?.add(ex.member_b);
    forbidden.get(ex.member_b)?.add(ex.member_a);
  }

  for (const id of memberIds) {
    if ((forbidden.get(id)?.size ?? 0) >= n) {
      return null;
    }
  }

  for (let attempt = 0; attempt < 300; attempt++) {
    const giftees = shuffleArray(memberIds);
    let valid = true;
    for (let i = 0; i < n; i++) {
      if (forbidden.get(memberIds[i])?.has(giftees[i])) {
        valid = false;
        break;
      }
    }
    if (valid) {
      return memberIds.map((giver_id, i) => ({
        giver_id,
        giftee_id: giftees[i],
      }));
    }
  }

  const givers = shuffleArray(memberIds);
  const usedGiftees = new Set<string>();
  const assigned = new Map<string, string>();
  let steps = 0;
  const MAX_STEPS = 10000;

  function backtrack(): boolean {
    if (assigned.size === n) return true;
    if (++steps > MAX_STEPS) return false;

    let bestGiver: string | null = null;
    let bestCandidates: string[] = [];

    for (const giver of givers) {
      if (assigned.has(giver)) continue;
      const blocked = forbidden.get(giver)!;
      const candidates: string[] = [];
      for (const candidate of memberIds) {
        if (!usedGiftees.has(candidate) && !blocked.has(candidate)) {
          candidates.push(candidate);
        }
      }
      if (candidates.length === 0) return false;
      if (bestGiver === null || candidates.length < bestCandidates.length) {
        bestGiver = giver;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }

    if (!bestGiver) return false;

    for (const giftee of shuffleArray(bestCandidates)) {
      assigned.set(bestGiver, giftee);
      usedGiftees.add(giftee);
      if (backtrack()) return true;
      usedGiftees.delete(giftee);
      assigned.delete(bestGiver);
    }

    return false;
  }

  if (!backtrack()) return null;

  return memberIds.map((giver_id) => ({
    giver_id,
    giftee_id: assigned.get(giver_id)!,
  }));
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ ok: false, error: 'Edge Function environment is not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ ok: false, error: 'Missing authorization token.' }, 401);
    }
    const jwt = authHeader.slice('Bearer '.length).trim();

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data: userData, error: userError } = await admin.auth.getUser(jwt);
    if (userError || !userData.user) {
      return jsonResponse({ ok: false, error: 'Invalid or expired guest session.' }, 401);
    }

    let payload: { room_id?: string };
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
    }

    const roomId = typeof payload.room_id === 'string' ? payload.room_id.trim() : '';
    if (!roomId) {
      return jsonResponse({ ok: false, error: 'room_id is required.' }, 400);
    }

    const { data: room, error: roomError } = await admin
      .from('rooms')
      .select('id, status')
      .eq('id', roomId)
      .maybeSingle();

    if (roomError) {
      console.error('draw room lookup error:', roomError);
      return jsonResponse({ ok: false, error: `Room lookup failed: ${roomError.message}` }, 500);
    }

    if (!room) {
      return jsonResponse({ ok: false, error: 'Room not found.' }, 404);
    }

    if (room.status === 'drawn') {
      return jsonResponse({ ok: false, error: 'The Secret Santa draw has already been started.' }, 409);
    }

    if (room.status === 'closed') {
      return jsonResponse({ ok: false, error: 'This room is closed.' }, 409);
    }

    const { data: members, error: membersError } = await admin
      .from('members')
      .select('id, user_id, is_host')
      .eq('room_id', roomId);

    if (membersError || !members) {
      return jsonResponse(
        { ok: false, error: `Failed to load room members: ${membersError?.message ?? 'unknown'}` },
        500
      );
    }

    const callerMember = members.find((m) => m.user_id === userData.user!.id);
    if (!callerMember || !callerMember.is_host) {
      return jsonResponse({ ok: false, error: 'Only the room host can start the draw.' }, 403);
    }

    if (members.length < 3) {
      return jsonResponse(
        { ok: false, error: 'Need at least 3 guests in the room before starting the draw.' },
        400
      );
    }

    const { data: exclusions, error: exclusionsError } = await admin
      .from('exclusions')
      .select('member_a, member_b')
      .eq('room_id', roomId);

    if (exclusionsError) {
      return jsonResponse(
        { ok: false, error: `Failed to load exclusion rules: ${exclusionsError.message}` },
        500
      );
    }

    const memberIds = members.map((m) => m.id);
    const assignments = buildSecretSantaDraw(memberIds, exclusions ?? []);

    if (!assignments) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Your exclusion rules make a valid Secret Santa match impossible. Remove one or more exclusions and try again.',
        },
        422
      );
    }

    // Clear any leftover rows safely before inserting new draw
    await admin.from('chits').delete().eq('room_id', roomId);
    await admin.from('santa_assignments').delete().eq('room_id', roomId);

    const assignmentRows = assignments.map((a) => ({
      room_id: roomId,
      giver_id: a.giver_id,
      giftee_id: a.giftee_id,
    }));

    const { error: assignInsertErr } = await admin
      .from('santa_assignments')
      .insert(assignmentRows);

    if (assignInsertErr) {
      return jsonResponse(
        { ok: false, error: `Failed to save Secret Santa assignments: ${assignInsertErr.message}` },
        500
      );
    }

    const positions = shuffleArray(memberIds.map((_, idx) => idx));
    const chitRows = positions.map((pos) => ({
      room_id: roomId,
      position: pos,
      picked_by: null,
      picked_at: null,
    }));

    const { error: chitInsertErr } = await admin.from('chits').insert(chitRows);
    if (chitInsertErr) {
      await admin.from('santa_assignments').delete().eq('room_id', roomId);
      return jsonResponse(
        { ok: false, error: `Failed to create folded chits: ${chitInsertErr.message}` },
        500
      );
    }

    const { error: statusErr } = await admin
      .from('rooms')
      .update({ status: 'drawn' })
      .eq('id', roomId)
      .eq('status', 'lobby');

    if (statusErr) {
      await admin.from('chits').delete().eq('room_id', roomId);
      await admin.from('santa_assignments').delete().eq('room_id', roomId);
      return jsonResponse(
        { ok: false, error: `Failed to update room status: ${statusErr.message}` },
        500
      );
    }

    return jsonResponse({ ok: true, count: memberIds.length });
  } catch (err) {
    console.error('draw edge function error:', err);
    return jsonResponse({ ok: false, error: 'Unexpected error running Secret Santa draw.' }, 500);
  }
});
