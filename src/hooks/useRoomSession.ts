import { useCallback, useEffect, useState } from 'react';
import { ensureAnonymousSession, getErrorMessage, supabase } from '../lib/supabase';
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomValidation';
import type { Member, Room, RoomPreview } from '../types/room';

export type RoomLoadState =
  | { status: 'loading' }
  | { status: 'invalid-code'; message: string }
  | { status: 'not-found'; code: string }
  | { status: 'needs-join'; code: string; preview: RoomPreview }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      room: Room;
      members: Member[];
      currentMember: Member;
      userId: string;
    };

export function useRoomSession(rawCode: string | undefined) {
  const code = normalizeRoomCode(rawCode ?? '');
  const [state, setState] = useState<RoomLoadState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!isValidRoomCode(code)) {
        setState({
          status: 'invalid-code',
          message: `"${rawCode ?? ''}" is not a valid 6-character room code.`,
        });
        return;
      }

      setState({ status: 'loading' });

      try {
        const session = await ensureAnonymousSession();
        if (!active) return;

        // RLS on `rooms` only returns the row if `auth.uid()` is already a member
        const { data: roomData, error: roomError } = await supabase
          .from('rooms')
          .select('*')
          .eq('code', code)
          .maybeSingle();

        if (roomError) throw roomError;
        if (!active) return;

        if (!roomData) {
          // Not a member yet (or room doesn't exist): fetch non-sensitive preview
          const { data: previewData, error: previewError } = await supabase.rpc(
            'get_room_preview_by_code',
            { p_code: code }
          );
          if (previewError) throw previewError;
          if (!active) return;

          const preview = Array.isArray(previewData)
            ? (previewData[0] as RoomPreview | undefined)
            : undefined;

          if (!preview) {
            setState({ status: 'not-found', code });
          } else {
            setState({ status: 'needs-join', code, preview });
          }
          return;
        }

        const room = roomData as Room;

        const { data: membersData, error: membersError } = await supabase
          .from('members')
          .select('id, room_id, user_id, display_name, is_host, joined_at')
          .eq('room_id', room.id)
          .order('joined_at', { ascending: true });

        if (membersError) throw membersError;
        if (!active) return;

        const members = (membersData ?? []) as Member[];
        const currentMember = members.find((m) => m.user_id === session.user.id);

        if (!currentMember) {
          setState({
            status: 'needs-join',
            code,
            preview: { id: room.id, code: room.code, name: room.name, status: room.status },
          });
          return;
        }

        setState({
          status: 'ready',
          room,
          members,
          currentMember,
          userId: session.user.id,
        });
      } catch (err) {
        if (!active) return;
        setState({
          status: 'error',
          message: getErrorMessage(err, 'Unable to load this room right now.'),
        });
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [code, rawCode, reloadKey]);

  // Realtime subscriptions for live room updates and live member list
  const activeRoomId = state.status === 'ready' ? state.room.id : null;
  const activeUserId = state.status === 'ready' ? state.userId : null;

  useEffect(() => {
    if (!activeRoomId || !activeUserId) return;

    const refreshMembers = async () => {
      const { data, error } = await supabase
        .from('members')
        .select('id, room_id, user_id, display_name, is_host, joined_at')
        .eq('room_id', activeRoomId)
        .order('joined_at', { ascending: true });

      if (error) return;
      const nextMembers = (data ?? []) as Member[];
      setState((prev) => {
        if (prev.status !== 'ready' || prev.room.id !== activeRoomId) return prev;
        const nextMe = nextMembers.find((m) => m.user_id === activeUserId);
        if (!nextMe) {
          return {
            status: 'needs-join',
            code: prev.room.code,
            preview: {
              id: prev.room.id,
              code: prev.room.code,
              name: prev.room.name,
              status: prev.room.status,
            },
          };
        }
        return {
          ...prev,
          members: nextMembers,
          currentMember: nextMe,
        };
      });
    };

    const channel = supabase
      .channel(`room-core-${activeRoomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${activeRoomId}`,
        },
        (payload) => {
          const updated = payload.new as Room;
          setState((prev) => {
            if (prev.status !== 'ready' || prev.room.id !== activeRoomId) return prev;
            return { ...prev, room: updated };
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'members',
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => {
          void refreshMembers();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeRoomId, activeUserId]);

  return { state, reload };
}
