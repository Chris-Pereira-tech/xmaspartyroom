import { useCallback, useEffect, useId, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { invokeDrawEdgeFunction } from '../lib/drawApi';
import {
  validateGiftBudget,
  validateRoomName,
  validateVenue,
} from '../lib/roomValidation';
import { getErrorMessage, supabase } from '../lib/supabase';
import type { Exclusion, Member } from '../types/room';
import type { RoomOutletContext } from './RoomLayout';

function toLocalDateTimeValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

type PendingDialog =
  | { kind: 'draw' }
  | { kind: 'reset'; pickedCount: number }
  | { kind: 'close-room' }
  | { kind: 'remove-member'; member: Member }
  | null;

export function HostSettingsPage() {
  const navigate = useNavigate();
  const { room, members, currentMember, reload } = useOutletContext<RoomOutletContext>();

  const nameId = useId();
  const venueId = useId();
  const dateId = useId();
  const budgetId = useId();
  const exAId = useId();
  const exBId = useId();

  const [partyName, setPartyName] = useState(room.name);
  const [venue, setVenue] = useState(room.venue);
  const [eventAtLocal, setEventAtLocal] = useState(() => toLocalDateTimeValue(room.event_at));
  const [giftBudget, setGiftBudget] = useState(room.gift_budget);

  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsFeedback, setDetailsFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [exclusions, setExclusions] = useState<Exclusion[]>([]);
  const [exMemberA, setExMemberA] = useState('');
  const [exMemberB, setExMemberB] = useState('');
  const [exError, setExError] = useState<string | null>(null);
  const [exBusy, setExBusy] = useState(false);

  const [pickedCount, setPickedCount] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingDialog, setPendingDialog] = useState<PendingDialog>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [toggleBusy, setToggleBusy] = useState<string | null>(null);

  const isClosed = room.status === 'closed';
  const isLobby = room.status === 'lobby';

  const loadHostMeta = useCallback(async () => {
    if (!currentMember.is_host) return;
    const [exRes, chitsRes] = await Promise.all([
      supabase
        .from('exclusions')
        .select('*')
        .eq('room_id', room.id)
        .order('created_at', { ascending: true }),
      supabase.from('chits').select('id, picked_by').eq('room_id', room.id),
    ]);

    if (!exRes.error) {
      setExclusions((exRes.data ?? []) as Exclusion[]);
    }
    if (!chitsRes.error) {
      const picked = (chitsRes.data ?? []).filter((c) => c.picked_by !== null).length;
      setPickedCount(picked);
    }
  }, [currentMember.is_host, room.id]);

  useEffect(() => {
    if (!currentMember.is_host) return;
    let active = true;
    void (async () => {
      const [exRes, chitsRes] = await Promise.all([
        supabase
          .from('exclusions')
          .select('*')
          .eq('room_id', room.id)
          .order('created_at', { ascending: true }),
        supabase.from('chits').select('id, picked_by').eq('room_id', room.id),
      ]);
      if (!active) return;
      if (!exRes.error) {
        setExclusions((exRes.data ?? []) as Exclusion[]);
      }
      if (!chitsRes.error) {
        const picked = (chitsRes.data ?? []).filter((c) => c.picked_by !== null).length;
        setPickedCount(picked);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentMember.is_host, room.id]);

  useEffect(() => {
    if (!currentMember.is_host) return;
    const channel = supabase
      .channel(`host-meta-${room.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chits', filter: `room_id=eq.${room.id}` },
        () => {
          void loadHostMeta();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'exclusions', filter: `room_id=eq.${room.id}` },
        () => {
          void loadHostMeta();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentMember.is_host, loadHostMeta, room.id]);

  if (!currentMember.is_host) {
    return (
      <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-lg">
        <h2 className="font-script text-3xl text-[#24194d]">Host Only</h2>
        <p className="mt-2 text-sm text-[#4a3b86]">
          Only the room host can manage party settings, exclusions, and Secret Santa draws.
        </p>
        <Link
          to={`/r/${room.code}`}
          className="font-condensed mt-5 inline-flex min-h-[44px] items-center rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
        >
          Back to Lobby
        </Link>
      </div>
    );
  }

  const memberNameById = new Map(members.map((m) => [m.id, m.display_name]));

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsFeedback(null);

    const nameErr = validateRoomName(partyName);
    const venueErr = validateVenue(venue);
    const budgetErr = validateGiftBudget(giftBudget);
    const parsedDate = new Date(eventAtLocal);
    const dateErr =
      !eventAtLocal || Number.isNaN(parsedDate.getTime()) ? 'Enter a valid date and time.' : null;

    const firstErr = nameErr || venueErr || dateErr || budgetErr;
    if (firstErr) {
      setDetailsFeedback({ ok: false, message: firstErr });
      return;
    }

    setSavingDetails(true);
    try {
      const { error } = await supabase
        .from('rooms')
        .update({
          name: partyName.trim(),
          venue: venue.trim(),
          event_at: parsedDate.toISOString(),
          gift_budget: giftBudget.trim(),
        })
        .eq('id', room.id);

      if (error) throw error;
      setDetailsFeedback({ ok: true, message: 'Party details saved!' });
      reload();
    } catch (err) {
      setDetailsFeedback({
        ok: false,
        message: getErrorMessage(err, 'Failed to save party details.'),
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleToggleSetting = async (
    field: 'pass_phone_mode' | 'allow_all_scores',
    nextValue: boolean
  ) => {
    setToggleBusy(field);
    setActionError(null);
    try {
      const { error } = await supabase
        .from('rooms')
        .update({ [field]: nextValue })
        .eq('id', room.id);
      if (error) throw error;
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Failed to update setting.'));
    } finally {
      setToggleBusy(null);
    }
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    setExError(null);

    if (!exMemberA || !exMemberB) {
      setExError('Select two guests who cannot draw each other.');
      return;
    }
    if (exMemberA === exMemberB) {
      setExError('Pick two different guests.');
      return;
    }

    const [a, b] = exMemberA < exMemberB ? [exMemberA, exMemberB] : [exMemberB, exMemberA];
    const duplicate = exclusions.some(
      (ex) =>
        (ex.member_a === a && ex.member_b === b) || (ex.member_a === b && ex.member_b === a)
    );
    if (duplicate) {
      setExError('That exclusion rule already exists.');
      return;
    }

    setExBusy(true);
    try {
      const { error } = await supabase.from('exclusions').insert({
        room_id: room.id,
        member_a: a,
        member_b: b,
      });
      if (error) throw error;
      setExMemberA('');
      setExMemberB('');
      await loadHostMeta();
    } catch (err) {
      setExError(getErrorMessage(err, 'Could not add exclusion.'));
    } finally {
      setExBusy(false);
    }
  };

  const handleRemoveExclusion = async (id: string) => {
    setExError(null);
    const { error } = await supabase.from('exclusions').delete().eq('id', id);
    if (error) {
      setExError(error.message);
    } else {
      await loadHostMeta();
    }
  };

  const executeConfirmedDialog = async () => {
    if (!pendingDialog) return;
    setDialogBusy(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      if (pendingDialog.kind === 'draw') {
        const res = await invokeDrawEdgeFunction(room.id);
        if (!res.ok) {
          setActionError(res.error || 'Could not start the draw.');
          setPendingDialog(null);
          return;
        }
        setPendingDialog(null);
        reload();
        navigate(`/r/${room.code}/santa`);
        return;
      }

      if (pendingDialog.kind === 'reset') {
        const { data, error } = await supabase.rpc('reset_draw', {
          p_room_id: room.id,
          p_force: true,
        });
        if (error) throw error;
        const result = (data ?? {}) as { ok?: boolean; error?: string };
        if (!result.ok) {
          setActionError(result.error || 'Could not reset the draw.');
          setPendingDialog(null);
          return;
        }
        setPendingDialog(null);
        setActionSuccess('Secret Santa draw reset back to Lobby.');
        await loadHostMeta();
        reload();
        return;
      }

      if (pendingDialog.kind === 'remove-member') {
        const { error } = await supabase
          .from('members')
          .delete()
          .eq('id', pendingDialog.member.id)
          .eq('room_id', room.id);
        if (error) throw error;
        setActionSuccess(`Removed ${pendingDialog.member.display_name} from the room.`);
        setPendingDialog(null);
        reload();
        return;
      }

      if (pendingDialog.kind === 'close-room') {
        const { error } = await supabase
          .from('rooms')
          .update({ status: 'closed' })
          .eq('id', room.id);
        if (error) throw error;
        setActionSuccess('Room is now closed (read-only).');
        setPendingDialog(null);
        reload();
      }
    } catch (err) {
      setActionError(getErrorMessage(err, 'Action failed. Please try again.'));
      setPendingDialog(null);
    } finally {
      setDialogBusy(false);
    }
  };

  const nonHostMembers = members.filter((m) => !m.is_host);

  return (
    <div className="space-y-5">
      {actionError && (
        <div
          role="alert"
          className="rounded-3xl border border-[#d6403f]/45 bg-[#fff2f2] p-4 text-sm font-semibold text-[#991b1b] shadow"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-3xl border border-[#2f6b4f]/35 bg-[#eef8f2] p-4 text-sm font-semibold text-[#1e4d37] shadow"
        >
          {actionSuccess}
        </div>
      )}

      {/* Secret Santa Draw Controls */}
      <section className="rounded-3xl border-2 border-white/85 bg-gradient-to-br from-[#5b4b9a] to-[#3d2f73] p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#ffc96b] uppercase">
              Secret Santa Control
            </p>
            <h2 className="font-script mt-1 text-2xl text-white sm:text-3xl">
              {isLobby
                ? 'Ready to Draw Names?'
                : room.status === 'drawn'
                ? 'Draw is Live!'
                : 'Room Closed'}
            </h2>
            <p className="mt-1 text-sm text-white/85">
              {isLobby
                ? `${members.length} guests in lobby. Need at least 3 guests to draw.`
                : room.status === 'drawn'
                ? `${pickedCount} of ${members.length} guests have picked their folded chit.`
                : 'This room is read-only. Secret Santa picks remain locked.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isLobby && (
              <button
                type="button"
                disabled={members.length < 3}
                onClick={() => setPendingDialog({ kind: 'draw' })}
                className="font-condensed min-h-[46px] cursor-pointer rounded-full border-2 border-white bg-[#ffc96b] px-6 py-2 text-sm font-bold tracking-wider text-[#24194d] uppercase shadow-md transition hover:bg-[#ffbe4d] disabled:cursor-not-allowed disabled:opacity-55"
              >
                Start Secret Santa Draw
              </button>
            )}

            {room.status === 'drawn' && (
              <>
                <Link
                  to={`/r/${room.code}/santa`}
                  className="font-condensed inline-flex min-h-[44px] items-center rounded-full border-2 border-white bg-[#2f6b4f] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
                >
                  Open Chit Table
                </Link>
                <button
                  type="button"
                  onClick={() => setPendingDialog({ kind: 'reset', pickedCount })}
                  className="font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white/80 bg-[#d6403f] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#b83231]"
                >
                  Reset Draw
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Party Details Form */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <h2 className="font-script text-2xl text-[#24194d]">Party Details</h2>
        <form onSubmit={handleSaveDetails} className="mt-4 space-y-4">
          <div>
            <label htmlFor={nameId} className="mb-1 block text-sm font-bold text-[#24194d]">
              Party Name
            </label>
            <input
              id={nameId}
              type="text"
              required
              disabled={isClosed}
              maxLength={80}
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 text-[#24194d] disabled:bg-[#f5f3fa]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={venueId} className="mb-1 block text-sm font-bold text-[#24194d]">
                Venue
              </label>
              <input
                id={venueId}
                type="text"
                disabled={isClosed}
                maxLength={120}
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 text-[#24194d] disabled:bg-[#f5f3fa]"
              />
            </div>

            <div>
              <label htmlFor={dateId} className="mb-1 block text-sm font-bold text-[#24194d]">
                Date &amp; Time
              </label>
              <input
                id={dateId}
                type="datetime-local"
                required
                disabled={isClosed}
                value={eventAtLocal}
                onChange={(e) => setEventAtLocal(e.target.value)}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d] disabled:bg-[#f5f3fa]"
              />
            </div>

            <div>
              <label htmlFor={budgetId} className="mb-1 block text-sm font-bold text-[#24194d]">
                Gift Budget
              </label>
              <input
                id={budgetId}
                type="text"
                disabled={isClosed}
                maxLength={40}
                value={giftBudget}
                onChange={(e) => setGiftBudget(e.target.value)}
                placeholder="e.g. $25"
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 text-[#24194d] disabled:bg-[#f5f3fa]"
              />
            </div>
          </div>

          {detailsFeedback && (
            <p
              role="status"
              aria-live="polite"
              className={`text-sm font-semibold ${
                detailsFeedback.ok ? 'text-[#2f6b4f]' : 'text-[#b91c1c]'
              }`}
            >
              {detailsFeedback.message}
            </p>
          )}

          {!isClosed && (
            <button
              type="submit"
              disabled={savingDetails}
              className="font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#493b82] disabled:opacity-60"
            >
              {savingDetails ? 'Saving...' : 'Save Party Details'}
            </button>
          )}
        </form>
      </section>

      {/* Room Modes & Toggles */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <h2 className="font-script text-2xl text-[#24194d]">Room Options</h2>
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#8b7fc7]/25 bg-[#f7f4fc] p-4">
            <div>
              <span className="block font-bold text-[#24194d]">
                Pass-the-phone Secret Santa mode
              </span>
              <span className="mt-0.5 block text-xs text-[#4a3b86]">
                Guests pick on the host&apos;s device by selecting their name and entering their 4-digit PIN.
              </span>
            </div>
            <input
              type="checkbox"
              disabled={isClosed || toggleBusy === 'pass_phone_mode'}
              checked={room.pass_phone_mode}
              onChange={(e) => void handleToggleSetting('pass_phone_mode', e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#5b4b9a]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#8b7fc7]/25 bg-[#f7f4fc] p-4">
            <div>
              <span className="block font-bold text-[#24194d]">Let all players add scores</span>
              <span className="mt-0.5 block text-xs text-[#4a3b86]">
                When off (default), only the host can award game points.
              </span>
            </div>
            <input
              type="checkbox"
              disabled={isClosed || toggleBusy === 'allow_all_scores'}
              checked={room.allow_all_scores}
              onChange={(e) => void handleToggleSetting('allow_all_scores', e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#2f6b4f]"
            />
          </label>
        </div>
      </section>

      {/* Exclusions Manager */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <h2 className="font-script text-2xl text-[#24194d]">Secret Santa Exclusions</h2>
        <p className="mt-1 text-sm text-[#4a3b86]">
          Pair two guests who should never draw each other (in either direction).
          {!isLobby && ' Exclusions are locked once the draw starts.'}
        </p>

        {isLobby && (
          <form onSubmit={handleAddExclusion} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={exAId} className="mb-1 block text-xs font-bold text-[#4a3b86] uppercase">
                Guest 1
              </label>
              <select
                id={exAId}
                value={exMemberA}
                onChange={(e) => setExMemberA(e.target.value)}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d]"
              >
                <option value="">Select guest...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={exBId} className="mb-1 block text-xs font-bold text-[#4a3b86] uppercase">
                Guest 2
              </label>
              <select
                id={exBId}
                value={exMemberB}
                onChange={(e) => setExMemberB(e.target.value)}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d]"
              >
                <option value="">Select guest...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={exBusy || members.length < 2}
                className="font-condensed min-h-[48px] w-full cursor-pointer rounded-full border-2 border-white bg-[#2f6b4f] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#25573f] disabled:opacity-55"
              >
                {exBusy ? 'Adding...' : 'Add Exclusion'}
              </button>
            </div>
          </form>
        )}

        {exError && (
          <p role="alert" className="mt-2 text-sm font-semibold text-[#b91c1c]">
            {exError}
          </p>
        )}

        {exclusions.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#f7f4fc] px-4 py-3 text-sm text-[#5b4b9a]">
            No exclusions set — anyone can draw anyone else.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {exclusions.map((ex) => (
              <li
                key={ex.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8b7fc7]/25 bg-[#f7f4fc] px-4 py-2.5 text-sm"
              >
                <span className="font-bold text-[#24194d]">
                  {memberNameById.get(ex.member_a) ?? 'Guest'} ↔{' '}
                  {memberNameById.get(ex.member_b) ?? 'Guest'}
                </span>
                {isLobby && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveExclusion(ex.id)}
                    className="font-condensed cursor-pointer rounded-full border border-[#d6403f]/40 bg-white px-3 py-1 text-xs font-bold tracking-wider text-[#b91c1c] uppercase hover:bg-[#fff2f2]"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Guest Removal (before draw) */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <h2 className="font-script text-2xl text-[#24194d]">Manage Guests</h2>
        <p className="mt-1 text-sm text-[#4a3b86]">
          {isLobby
            ? 'Remove guests before starting the draw if someone joined by mistake.'
            : 'Guest list is locked while a draw is active or room is closed.'}
        </p>

        {nonHostMembers.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#f7f4fc] px-4 py-3 text-sm text-[#5b4b9a]">
            No other guests have joined yet. Share your room code from the Lobby!
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {nonHostMembers.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#8b7fc7]/25 bg-white px-4 py-2.5"
              >
                <span className="font-bold text-[#24194d]">{member.display_name}</span>
                {isLobby && (
                  <button
                    type="button"
                    onClick={() => setPendingDialog({ kind: 'remove-member', member })}
                    className="font-condensed min-h-[36px] cursor-pointer rounded-full border border-[#d6403f]/40 bg-white px-3.5 text-xs font-bold tracking-wider text-[#b91c1c] uppercase hover:bg-[#fff2f2]"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Close Room */}
      {!isClosed && (
        <section className="rounded-3xl border-2 border-[#d6403f]/30 bg-white/95 p-5 shadow-lg sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-script text-2xl text-[#24194d]">Close Party Room</h2>
              <p className="mt-1 text-sm text-[#4a3b86]">
                Makes the room read-only after the party wraps up. The photo album and final leaderboard stay viewable.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingDialog({ kind: 'close-room' })}
              className="font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#d6403f] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#b83231]"
            >
              Close Room
            </button>
          </div>
        </section>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={pendingDialog !== null}
        busy={dialogBusy}
        destructive={
          pendingDialog?.kind === 'close-room' ||
          pendingDialog?.kind === 'remove-member' ||
          (pendingDialog?.kind === 'reset' && pendingDialog.pickedCount > 0)
        }
        title={
          pendingDialog?.kind === 'draw'
            ? 'Start Secret Santa Draw?'
            : pendingDialog?.kind === 'reset'
            ? pendingDialog.pickedCount > 0
              ? 'Wipe All Picks & Reset Draw?'
              : 'Reset Secret Santa Draw?'
            : pendingDialog?.kind === 'remove-member'
            ? `Remove ${pendingDialog.member.display_name}?`
            : 'Close This Room?'
        }
        description={
          pendingDialog?.kind === 'draw'
            ? `This will secretly match all ${members.length} guests (respecting ${exclusions.length} exclusion rule${exclusions.length === 1 ? '' : 's'}) and deal ${members.length} folded chits onto the table.`
            : pendingDialog?.kind === 'reset'
            ? pendingDialog.pickedCount > 0
              ? `Warning: ${pendingDialog.pickedCount} guest(s) have already picked a chit! Resetting will permanently wipe all existing picks and assignments.`
              : 'Nobody has picked a chit yet. Resetting returns the room to Lobby so you can edit guests or exclusions.'
            : pendingDialog?.kind === 'remove-member'
            ? `${pendingDialog.member.display_name} will be removed from the lobby before the draw.`
            : 'Closing the room makes all settings, scores, and uploads read-only. Members can still view the photo album and leaderboard.'
        }
        confirmLabel={
          pendingDialog?.kind === 'draw'
            ? 'Start Draw'
            : pendingDialog?.kind === 'reset'
            ? pendingDialog.pickedCount > 0
              ? 'Wipe & Reset'
              : 'Reset Draw'
            : pendingDialog?.kind === 'remove-member'
            ? 'Remove Guest'
            : 'Close Room'
        }
        onConfirm={() => void executeConfirmedDialog()}
        onCancel={() => {
          if (!dialogBusy) setPendingDialog(null);
        }}
      />
    </div>
  );
}
