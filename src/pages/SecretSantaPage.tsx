import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Link, useOutletContext } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useReducedMotionAndVisibility } from '../hooks/useReducedMotionAndVisibility';
import { invokeDrawEdgeFunction } from '../lib/drawApi';
import { PIN_REGEX } from '../lib/roomValidation';
import { getErrorMessage, supabase } from '../lib/supabase';
import type { Chit, RevealGifteeResult } from '../types/room';
import type { RoomOutletContext } from './RoomLayout';

const REVEAL_AUTO_HIDE_SECONDS = 8;

interface ActiveReveal {
  gifteeName: string;
  giftBudget: string;
  forMemberName?: string;
  secondsLeft: number;
}

export function SecretSantaPage() {
  const { room, members, currentMember, reload } = useOutletContext<RoomOutletContext>();
  const { prefersReducedMotion } = useReducedMotionAndVisibility();

  const passMemberSelectId = useId();
  const passPinId = useId();

  const [chits, setChits] = useState<Chit[]>([]);
  const [loadingChits, setLoadingChits] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [shuffledDrawKey, setShuffledDrawKey] = useState<string | null>(null);
  const [pickingChitId, setPickingChitId] = useState<string | null>(null);
  const [revealingSaved, setRevealingSaved] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeReveal, setActiveReveal] = useState<ActiveReveal | null>(null);

  // Pass-the-phone mode controls (host only)
  const [passMemberId, setPassMemberId] = useState('');
  const [passPin, setPassPin] = useState('');
  const [passShowPin, setPassShowPin] = useState(false);

  // Quick Start Draw dialog for host right on /santa
  const [confirmDrawOpen, setConfirmDrawOpen] = useState(false);
  const [startingDraw, setStartingDraw] = useState(false);

  const hideIntervalRef = useRef<number | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideIntervalRef.current !== null) {
      window.clearInterval(hideIntervalRef.current);
      hideIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHideTimer();
  }, [clearHideTimer]);

  const fetchChits = useCallback(async () => {
    if (room.status === 'lobby') {
      return;
    }

    const { data, error } = await supabase
      .from('chits')
      .select('id, room_id, position, picked_by, picked_at')
      .eq('room_id', room.id)
      .order('position', { ascending: true });

    if (error) {
      setLoadError(error.message);
      setLoadingChits(false);
      return;
    }

    setLoadError(null);
    setChits((data ?? []) as Chit[]);
    setLoadingChits(false);
  }, [room.id, room.status]);

  useEffect(() => {
    if (room.status === 'lobby') return;
    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from('chits')
        .select('id, room_id, position, picked_by, picked_at')
        .eq('room_id', room.id)
        .order('position', { ascending: true });

      if (!active) return;
      if (error) {
        setLoadError(error.message);
        setLoadingChits(false);
        return;
      }
      setLoadError(null);
      setChits((data ?? []) as Chit[]);
      setLoadingChits(false);
    })();
    return () => {
      active = false;
    };
  }, [room.id, room.status]);

  useEffect(() => {
    const channel = supabase
      .channel(`santa-chits-${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chits',
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          void fetchChits();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchChits, room.id]);

  // Run the shuffle box intro whenever entering 'drawn' state before user picks
  const myPickedChit = chits.find((c) => c.picked_by === currentMember.id) ?? null;
  const unpickedChits = chits.filter((c) => c.picked_by === null);
  const pickedCount = chits.filter((c) => c.picked_by !== null).length;
  const totalCount = chits.length || members.length;
  const currentDrawKey = chits.length > 0 ? chits[0].id : null;
  const boxPhase: 'shuffling' | 'fanned' =
    prefersReducedMotion || !currentDrawKey || shuffledDrawKey === currentDrawKey
      ? 'fanned'
      : 'shuffling';

  useEffect(() => {
    if (room.status !== 'drawn' || prefersReducedMotion || !currentDrawKey) return;
    if (shuffledDrawKey === currentDrawKey) return;
    const timer = window.setTimeout(() => {
      setShuffledDrawKey(currentDrawKey);
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [currentDrawKey, prefersReducedMotion, room.status, shuffledDrawKey]);

  const triggerReveal = useCallback(
    (gifteeName: string, giftBudget: string, forMemberName?: string) => {
      clearHideTimer();
      setActiveReveal({
        gifteeName,
        giftBudget,
        forMemberName,
        secondsLeft: REVEAL_AUTO_HIDE_SECONDS,
      });

      if (!prefersReducedMotion) {
        try {
          void confetti({
            particleCount: 75,
            spread: 68,
            origin: { y: 0.62 },
            disableForReducedMotion: true,
            colors: ['#ffc96b', '#d6403f', '#2f6b4f', '#5b4b9a', '#ffffff'],
          });
        } catch {
          // Ignore confetti canvas errors in headless/constrained environments
        }
      }

      hideIntervalRef.current = window.setInterval(() => {
        setActiveReveal((prev) => {
          if (!prev) return null;
          if (prev.secondsLeft <= 1) {
            clearHideTimer();
            return null;
          }
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        });
      }, 1000);
    },
    [clearHideTimer, prefersReducedMotion]
  );

  const handleDismissReveal = () => {
    clearHideTimer();
    setActiveReveal(null);
  };

  const handleStartDraw = async () => {
    setStartingDraw(true);
    setActionError(null);
    const res = await invokeDrawEdgeFunction(room.id);
    setStartingDraw(false);
    setConfirmDrawOpen(false);
    if (!res.ok) {
      setActionError(res.error || 'Could not start the Secret Santa draw.');
      return;
    }
    reload();
  };

  const handleTapChit = async (chit: Chit) => {
    if (pickingChitId || activeReveal) return;
    setActionError(null);

    if (room.pass_phone_mode) {
      if (!currentMember.is_host) {
        setActionError('Pass-the-phone mode is active. Please pick on the host device.');
        return;
      }
      if (!passMemberId) {
        setActionError('Select which guest is picking first.');
        document.getElementById(passMemberSelectId)?.focus();
        return;
      }
      if (!PIN_REGEX.test(passPin.trim())) {
        setActionError('Enter that guest’s 4-digit PIN before tapping a chit.');
        document.getElementById(passPinId)?.focus();
        return;
      }

      setPickingChitId(chit.id);
      try {
        const { data, error } = await supabase.rpc('pick_chit_for_member', {
          p_chit_id: chit.id,
          p_member_id: passMemberId,
          p_pin: passPin.trim(),
        });
        if (error) throw error;
        const result = (data ?? {}) as RevealGifteeResult;
        if (!result.ok || !result.giftee_name) {
          setActionError(result.error || 'Could not pick that chit.');
          void fetchChits();
          return;
        }
        const chosenName = members.find((m) => m.id === passMemberId)?.display_name;
        setPassPin('');
        setPassMemberId('');
        await fetchChits();
        triggerReveal(result.giftee_name, result.gift_budget ?? room.gift_budget, chosenName);
      } catch (err) {
        setActionError(getErrorMessage(err, 'Failed to pick chit.'));
      } finally {
        setPickingChitId(null);
      }
      return;
    }

    setPickingChitId(chit.id);
    try {
      const { data, error } = await supabase.rpc('pick_chit', {
        p_chit_id: chit.id,
      });
      if (error) throw error;
      const result = (data ?? {}) as RevealGifteeResult;
      if (!result.ok || !result.giftee_name) {
        setActionError(result.error || 'Someone just grabbed that chit! Try another one.');
        void fetchChits();
        return;
      }
      await fetchChits();
      triggerReveal(result.giftee_name, result.gift_budget ?? room.gift_budget);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Network error picking chit.'));
    } finally {
      setPickingChitId(null);
    }
  };

  const handleRevealMyGiftee = async () => {
    setActionError(null);
    setRevealingSaved(true);
    try {
      const { data, error } = await supabase.rpc('reveal_my_giftee', {
        p_room_id: room.id,
      });
      if (error) throw error;
      const result = (data ?? {}) as RevealGifteeResult;
      if (!result.ok || !result.giftee_name) {
        setActionError(result.error || 'Could not reveal your giftee.');
        return;
      }
      triggerReveal(result.giftee_name, result.gift_budget ?? room.gift_budget);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to reveal giftee.'));
    } finally {
      setRevealingSaved(false);
    }
  };

  const handlePassPhoneRevealExisting = async () => {
    setActionError(null);
    if (!passMemberId) {
      setActionError('Select a guest to view their Secret Santa giftee.');
      return;
    }
    if (!PIN_REGEX.test(passPin.trim())) {
      setActionError('Enter that guest’s 4-digit PIN.');
      return;
    }

    setRevealingSaved(true);
    try {
      const { data, error } = await supabase.rpc('reveal_member_giftee_pass_phone', {
        p_room_id: room.id,
        p_member_id: passMemberId,
        p_pin: passPin.trim(),
      });
      if (error) throw error;
      const result = (data ?? {}) as RevealGifteeResult;
      if (!result.ok || !result.giftee_name) {
        setActionError(result.error || 'Could not reveal giftee.');
        return;
      }
      const chosenName = members.find((m) => m.id === passMemberId)?.display_name;
      setPassPin('');
      triggerReveal(result.giftee_name, result.gift_budget ?? room.gift_budget, chosenName);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to reveal giftee.'));
    } finally {
      setRevealingSaved(false);
    }
  };

  // Pre-draw state
  if (room.status === 'lobby') {
    return (
      <div className="space-y-4">
        {actionError && (
          <div
            role="alert"
            className="rounded-3xl border border-[#d6403f]/45 bg-[#fff2f2] p-4 text-sm font-semibold text-[#991b1b]"
          >
            {actionError}
          </div>
        )}

        <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-lg sm:p-9">
          <div
            aria-hidden="true"
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#ffc96b] bg-[#5b4b9a] text-2xl text-[#ffc96b] shadow-md"
          >
            🎁
          </div>
          <h2 className="font-script mt-4 text-3xl text-[#24194d]">
            {currentMember.is_host
              ? 'Ready to Start the Secret Santa Draw?'
              : 'Waiting for the host to start the draw'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4a3b86]">
            {currentMember.is_host
              ? `${members.length} guests are in the room. Need at least 3 guests before dealing the chits. Set exclusions in Host Settings first if needed.`
              : `There are currently ${members.length} guests checked in. Once your host starts the draw, folded paper chits will appear right here!`}
          </p>

          {currentMember.is_host && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={members.length < 3}
                onClick={() => setConfirmDrawOpen(true)}
                className="font-condensed min-h-[46px] cursor-pointer rounded-full border-2 border-white bg-[#d6403f] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#b83231] disabled:cursor-not-allowed disabled:opacity-55"
              >
                Start Draw
              </button>
              <Link
                to={`/r/${room.code}/host`}
                className="font-condensed inline-flex min-h-[46px] items-center rounded-full border border-[#8b7fc7]/45 bg-white px-5 py-2 text-sm font-bold tracking-wider text-[#5b4b9a] uppercase hover:bg-[#f7f4fc]"
              >
                Manage Exclusions
              </Link>
            </div>
          )}
        </div>

        <ConfirmDialog
          open={confirmDrawOpen}
          busy={startingDraw}
          title="Start Secret Santa Draw?"
          description={`This will secretly assign Secret Santa pairs for all ${members.length} guests and fan out ${members.length} folded chits on everyone's screen.`}
          confirmLabel="Start Draw"
          onConfirm={() => void handleStartDraw()}
          onCancel={() => {
            if (!startingDraw) setConfirmDrawOpen(false);
          }}
        />
      </div>
    );
  }

  // Loading / error states
  if (loadingChits) {
    return (
      <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-8 text-center shadow-lg">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#8b7fc7]/30 border-t-[#5b4b9a]" />
        <p className="mt-3 text-sm font-bold text-[#24194d]">Preparing folded chits...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-lg">
        <p className="text-sm font-semibold text-[#991b1b]">{loadError}</p>
        <button
          type="button"
          onClick={() => void fetchChits()}
          className="font-condensed mt-4 min-h-[42px] cursor-pointer rounded-full bg-[#5b4b9a] px-5 py-2 text-xs font-bold tracking-wider text-white uppercase"
        >
          Retry
        </button>
      </div>
    );
  }

  const pickedMemberIds = new Set(
    chits.map((c) => c.picked_by).filter((id): id is string => Boolean(id))
  );
  const selectedPassMember = members.find((m) => m.id === passMemberId) ?? null;
  const selectedPassAlreadyPicked = selectedPassMember
    ? pickedMemberIds.has(selectedPassMember.id)
    : false;

  return (
    <div className="space-y-5">
      {/* Status & Live Counter Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-white/85 bg-white/95 px-5 py-4 shadow-lg">
        <div>
          <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
            Secret Santa Table
          </p>
          <h2 className="font-script text-2xl text-[#24194d]">
            {pickedCount} of {totalCount} have picked
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {room.gift_budget && (
            <span className="rounded-full border border-[#ffc96b] bg-[#fff8e6] px-3 py-1 text-xs font-bold text-[#8a5a00]">
              Budget: {room.gift_budget}
            </span>
          )}
          {room.pass_phone_mode && (
            <span className="font-condensed rounded-full bg-[#5b4b9a] px-3 py-1 text-xs font-bold tracking-wider text-white uppercase">
              Pass-the-Phone
            </span>
          )}
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-3xl border border-[#d6403f]/45 bg-[#fff2f2] p-4 text-sm font-semibold text-[#991b1b] shadow"
        >
          {actionError}
        </div>
      )}

      {/* 3D Reveal Card Overlay / Spotlight */}
      <AnimatePresence>
        {activeReveal && (
          <motion.section
            key="reveal-card"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: prefersReducedMotion ? 0.2 : 0.35 }}
            className="door-perspective"
          >
            <motion.div
              initial={prefersReducedMotion ? { rotateY: 0 } : { rotateY: 180 }}
              animate={{ rotateY: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border-4 border-[#ffc96b] bg-gradient-to-b from-[#fffdf7] to-[#fff4dd] p-6 text-center shadow-[0_24px_60px_rgba(36,25,77,0.35)] sm:p-8"
            >
              <p className="font-condensed text-xs font-bold tracking-widest text-[#d6403f] uppercase">
                {activeReveal.forMemberName
                  ? `${activeReveal.forMemberName}'s Secret Giftee`
                  : 'Your Secret Santa Giftee'}
              </p>
              <p className="font-script mt-3 text-4xl text-[#24194d] sm:text-5xl">
                {activeReveal.gifteeName}
              </p>
              <p className="mt-3 text-sm font-bold text-[#4a3b86]">
                Gift Budget: {activeReveal.giftBudget || 'No limit set'}
              </p>
              <p className="mt-2 text-xs font-semibold text-[#6b5ca5]">
                Auto-hiding in {activeReveal.secondsLeft}s so nobody peeks!
              </p>
              <button
                type="button"
                onClick={handleDismissReveal}
                className="font-condensed mt-5 min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#24194d] px-7 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#3b2d73]"
              >
                Hide Now
              </button>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Pass-the-phone host controls */}
      {room.pass_phone_mode && currentMember.is_host && room.status === 'drawn' && !activeReveal && (
        <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg">
          <p className="font-condensed text-xs font-bold tracking-wider text-[#5b4b9a] uppercase">
            Host Device — Pass the Phone
          </p>
          <p className="mt-1 text-sm text-[#4a3b86]">
            Select your name, enter your 4-digit PIN, then tap any folded chit below.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={passMemberSelectId}
                className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
              >
                Who is holding the phone?
              </label>
              <select
                id={passMemberSelectId}
                value={passMemberId}
                onChange={(e) => {
                  setPassMemberId(e.target.value);
                  setActionError(null);
                }}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d]"
              >
                <option value="">Select guest...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name} {pickedMemberIds.has(m.id) ? '(Already picked)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={passPinId}
                className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
              >
                Guest&apos;s 4-Digit PIN
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={passPinId}
                  type={passShowPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  value={passPin}
                  onChange={(e) => setPassPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="1225"
                  autoComplete="off"
                  className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 font-mono tracking-[0.35em] text-[#24194d]"
                />
                <button
                  type="button"
                  onClick={() => setPassShowPin((v) => !v)}
                  className="font-condensed min-h-[48px] shrink-0 cursor-pointer rounded-2xl border border-[#8b7fc7]/45 bg-[#f7f4fc] px-3 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase"
                >
                  {passShowPin ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>

          {selectedPassAlreadyPicked && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f7f4fc] p-3.5">
              <p className="text-sm font-semibold text-[#24194d]">
                {selectedPassMember?.display_name} has already picked a chit.
              </p>
              <button
                type="button"
                disabled={revealingSaved}
                onClick={() => void handlePassPhoneRevealExisting()}
                className="font-condensed min-h-[42px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-5 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow"
              >
                {revealingSaved ? 'Checking...' : 'Show Giftee Again'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Non-host message when pass-the-phone mode is on */}
      {room.pass_phone_mode && !currentMember.is_host && !myPickedChit && (
        <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-6 text-center shadow-lg">
          <h3 className="font-script text-2xl text-[#24194d]">Pass-the-Phone Mode Active</h3>
          <p className="mt-2 text-sm text-[#4a3b86]">
            Your host enabled pass-the-phone mode. Take a turn on the host&apos;s device with your 4-digit PIN to draw your chit!
          </p>
        </section>
      )}

      {/* Normal Mode: Already Picked State */}
      {!room.pass_phone_mode && myPickedChit && !activeReveal && (
        <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-lg">
          <span className="font-condensed inline-block rounded-full bg-[#eef8f2] px-3 py-1 text-xs font-bold tracking-wider text-[#2f6b4f] uppercase">
            Chit Picked
          </span>
          <h3 className="font-script mt-2 text-3xl text-[#24194d]">
            You Already Picked Your Secret Santa!
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#4a3b86]">
            Forgot who you got? Tap below to peek privately—it will auto-hide after 8 seconds.
          </p>
          <button
            type="button"
            disabled={revealingSaved}
            onClick={() => void handleRevealMyGiftee()}
            className="font-condensed mt-5 min-h-[48px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-7 py-2.5 text-sm font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#493b82] disabled:opacity-60"
          >
            {revealingSaved ? 'Unfolding...' : 'Show my giftee'}
          </button>
        </section>
      )}

      {/* Room closed state if user never picked */}
      {room.status === 'closed' && !myPickedChit && (
        <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-6 text-center shadow-lg">
          <h3 className="font-script text-2xl text-[#24194d]">Room Closed</h3>
          <p className="mt-1 text-sm text-[#4a3b86]">
            Chit picking is closed because the host ended this room.
          </p>
        </section>
      )}

      {/* Folded Chits Table (shown when user can pick in normal mode, or host in pass-phone mode) */}
      {room.status === 'drawn' &&
        !activeReveal &&
        ((!room.pass_phone_mode && !myPickedChit) ||
          (room.pass_phone_mode && currentMember.is_host && !selectedPassAlreadyPicked)) && (
          <section className="rounded-3xl border-2 border-white/85 bg-white/92 p-5 shadow-lg sm:p-6">
            {boxPhase === 'shuffling' ? (
              <div className="flex flex-col items-center py-10 text-center">
                <motion.div
                  animate={{
                    rotate: [0, -7, 7, -6, 6, -3, 3, 0],
                    scale: [1, 1.06, 1.02, 1.08, 1],
                  }}
                  transition={{ duration: 1.05, ease: 'easeInOut' }}
                  className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-[#ffc96b] bg-gradient-to-b from-[#d6403f] to-[#a82928] text-4xl shadow-xl"
                >
                  🎁
                </motion.div>
                <p className="font-script mt-4 text-2xl text-[#24194d]">
                  Shuffling the Secret Santa box...
                </p>
                <p className="mt-1 text-xs font-semibold text-[#5b4b9a]">
                  Dealing {unpickedChits.length} folded paper chits
                </p>
              </div>
            ) : unpickedChits.length === 0 ? (
              <div className="py-8 text-center">
                <p className="font-script text-2xl text-[#24194d]">
                  Every chit has been picked!
                </p>
              </div>
            ) : (
              <div>
                <p className="mb-4 text-center text-sm font-semibold text-[#4a3b86]">
                  Tap any folded paper chit below to reveal your Secret Santa match:
                </p>

                <motion.div
                  layout
                  initial={prefersReducedMotion ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
                >
                  <AnimatePresence>
                    {unpickedChits.map((chit, idx) => {
                      const tiltDeg = prefersReducedMotion ? 0 : ((chit.position % 5) - 2) * 2.2;
                      const isPickingThis = pickingChitId === chit.id;
                      return (
                        <motion.button
                          key={chit.id}
                          layout
                          type="button"
                          disabled={Boolean(pickingChitId)}
                          onClick={() => void handleTapChit(chit)}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.65, y: 20, rotate: 0 }
                          }
                          animate={{ opacity: 1, scale: 1, y: 0, rotate: tiltDeg }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.75, y: -16 }
                          }
                          whileHover={
                            prefersReducedMotion ? undefined : { y: -6, scale: 1.04, rotate: 0 }
                          }
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                          transition={{
                            duration: prefersReducedMotion ? 0.2 : 0.35,
                            delay: prefersReducedMotion ? 0 : Math.min(idx * 0.04, 0.35),
                          }}
                          className="group relative flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-[#e4d9b8] bg-gradient-to-b from-[#fffdf7] via-[#fdf6e4] to-[#f7ebc8] p-4 shadow-[0_8px_20px_rgba(36,25,77,0.14)] transition-shadow hover:shadow-[0_14px_28px_rgba(36,25,77,0.22)] disabled:cursor-wait disabled:opacity-70"
                        >
                          {/* Folded paper crease accent */}
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-3 top-2.5 h-px bg-[#d8c79a]/65"
                          />
                          <span
                            aria-hidden="true"
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d6403f]/30 bg-[#d6403f]/10 text-lg"
                          >
                            🎄
                          </span>
                          <span className="font-condensed mt-2 text-sm font-bold tracking-wider text-[#24194d] uppercase">
                            {isPickingThis ? 'Opening...' : `Chit #${chit.position + 1}`}
                          </span>
                          <span className="text-[11px] font-semibold text-[#5b4b9a]">
                            Tap to unfold
                          </span>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </section>
        )}
    </div>
  );
}
