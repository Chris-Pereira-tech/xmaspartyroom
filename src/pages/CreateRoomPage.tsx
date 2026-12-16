import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { ensureAnonymousSession, getErrorMessage, supabase } from '../lib/supabase';
import {
  validateDisplayName,
  validateGiftBudget,
  validatePin,
  validateRoomName,
  validateVenue,
} from '../lib/roomValidation';
import type { CreateRoomResult } from '../types/room';

function defaultPartyDateTimeLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const dec24 = new Date(year, 11, 24, 19, 0);
  const target = dec24.getTime() > now.getTime() ? dec24 : new Date(now.getTime() + 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(
    target.getHours()
  )}:${pad(target.getMinutes())}`;
}

export function CreateRoomPage() {
  const navigate = useNavigate();
  const partyNameId = useId();
  const partyNameErrId = useId();
  const venueId = useId();
  const venueErrId = useId();
  const dateId = useId();
  const dateErrId = useId();
  const budgetId = useId();
  const budgetErrId = useId();
  const hostNameId = useId();
  const hostNameErrId = useId();
  const pinId = useId();
  const pinHintId = useId();
  const pinErrId = useId();

  const [partyName, setPartyName] = useState('');
  const [venue, setVenue] = useState('');
  const [eventAtLocal, setEventAtLocal] = useState(defaultPartyDateTimeLocal);
  const [giftBudget, setGiftBudget] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Create a Room — Xmas Room';
    void ensureAnonymousSession().catch(() => {
      // Errors surface clearly on submit if env or auth is not ready
    });
  }, []);

  const validateField = (key: string): string | undefined => {
    let err: string | null = null;
    if (key === 'partyName') err = validateRoomName(partyName);
    if (key === 'venue') err = validateVenue(venue);
    if (key === 'eventAt') {
      const d = new Date(eventAtLocal);
      err = !eventAtLocal || Number.isNaN(d.getTime()) ? 'Choose a valid party date and time.' : null;
    }
    if (key === 'giftBudget') err = validateGiftBudget(giftBudget);
    if (key === 'displayName') err = validateDisplayName(displayName);
    if (key === 'pin') err = validatePin(pin);

    const msg = err ?? undefined;
    setErrors((prev) => ({ ...prev, [key]: msg }));
    return msg;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const eParty = validateField('partyName');
    const eVenue = validateField('venue');
    const eDate = validateField('eventAt');
    const eBudget = validateField('giftBudget');
    const eName = validateField('displayName');
    const ePin = validateField('pin');

    if (eParty || eVenue || eDate || eBudget || eName || ePin) {
      const firstId = eParty
        ? partyNameId
        : eVenue
        ? venueId
        : eDate
        ? dateId
        : eBudget
        ? budgetId
        : eName
        ? hostNameId
        : pinId;
      document.getElementById(firstId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await ensureAnonymousSession();
      const isoEventAt = new Date(eventAtLocal).toISOString();
      const { data, error } = await supabase.rpc('create_room', {
        p_name: partyName.trim(),
        p_venue: venue.trim(),
        p_event_at: isoEventAt,
        p_gift_budget: giftBudget.trim(),
        p_display_name: displayName.trim(),
        p_pin: pin.trim(),
      });

      if (error) throw error;

      const result = (data ?? {}) as CreateRoomResult;
      if (!result.ok || !result.code) {
        setSubmitError(result.error || 'Could not create the room. Please try again.');
        return;
      }

      navigate(`/r/${result.code}`);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Something went wrong creating your room.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell
      rightSlot={
        <Link
          to="/join"
          className="font-condensed inline-flex min-h-[40px] items-center rounded-full border border-white/80 bg-[#8b7fc7]/90 px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#5b4b9a]"
        >
          Join Instead
        </Link>
      }
    >
      <div className="mx-auto w-full max-w-lg rounded-3xl border-2 border-white/85 bg-white/95 p-6 text-[#24194d] shadow-[0_20px_60px_rgba(36,25,77,0.32)] sm:p-7">
        <div className="mb-5">
          <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
            Host Setup
          </p>
          <h1 className="font-script mt-1 text-3xl text-[#24194d]">Create a Holiday Room</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4a3b86]">
            Set your party details and host PIN. We&apos;ll generate a 6-character code to share with your guests.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor={partyNameId} className="mb-1 block text-sm font-bold text-[#24194d]">
              Party Name <span aria-hidden="true">*</span>
            </label>
            <input
              id={partyNameId}
              name="party_name"
              type="text"
              required
              maxLength={80}
              value={partyName}
              onChange={(e) => {
                setPartyName(e.target.value);
                if (errors.partyName) setErrors((p) => ({ ...p, partyName: undefined }));
              }}
              onBlur={() => {
                if (partyName.length > 0) validateField('partyName');
              }}
              placeholder="e.g. Elf Squad Christmas Eve"
              enterKeyHint="next"
              aria-invalid={errors.partyName ? 'true' : 'false'}
              aria-describedby={errors.partyName ? partyNameErrId : undefined}
              className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 text-[#24194d] placeholder:text-[#6b5ca5]/65"
            />
            {errors.partyName && (
              <p id={partyNameErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                {errors.partyName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={venueId} className="mb-1 block text-sm font-bold text-[#24194d]">
              Venue / Location
            </label>
            <input
              id={venueId}
              name="venue"
              type="text"
              maxLength={120}
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                if (errors.venue) setErrors((p) => ({ ...p, venue: undefined }));
              }}
              onBlur={() => validateField('venue')}
              placeholder="e.g. Maya's Living Room or Zoom"
              enterKeyHint="next"
              aria-invalid={errors.venue ? 'true' : 'false'}
              aria-describedby={errors.venue ? venueErrId : undefined}
              className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 text-[#24194d] placeholder:text-[#6b5ca5]/65"
            />
            {errors.venue && (
              <p id={venueErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                {errors.venue}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={dateId} className="mb-1 block text-sm font-bold text-[#24194d]">
                Date &amp; Time <span aria-hidden="true">*</span>
              </label>
              <input
                id={dateId}
                name="event_at"
                type="datetime-local"
                required
                value={eventAtLocal}
                onChange={(e) => {
                  setEventAtLocal(e.target.value);
                  if (errors.eventAt) setErrors((p) => ({ ...p, eventAt: undefined }));
                }}
                onBlur={() => validateField('eventAt')}
                aria-invalid={errors.eventAt ? 'true' : 'false'}
                aria-describedby={errors.eventAt ? dateErrId : undefined}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-3.5 py-2.5 text-[#24194d]"
              />
              {errors.eventAt && (
                <p id={dateErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                  {errors.eventAt}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={budgetId} className="mb-1 block text-sm font-bold text-[#24194d]">
                Gift Budget
              </label>
              <input
                id={budgetId}
                name="gift_budget"
                type="text"
                maxLength={40}
                value={giftBudget}
                onChange={(e) => {
                  setGiftBudget(e.target.value);
                  if (errors.giftBudget) setErrors((p) => ({ ...p, giftBudget: undefined }));
                }}
                onBlur={() => validateField('giftBudget')}
                placeholder="e.g. $25 or ₹1,000"
                enterKeyHint="next"
                aria-invalid={errors.giftBudget ? 'true' : 'false'}
                aria-describedby={errors.giftBudget ? budgetErrId : undefined}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 text-[#24194d] placeholder:text-[#6b5ca5]/65"
              />
              {errors.giftBudget && (
                <p id={budgetErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                  {errors.giftBudget}
                </p>
              )}
            </div>
          </div>

          <hr className="border-[#8b7fc7]/25" />

          <div>
            <label htmlFor={hostNameId} className="mb-1 block text-sm font-bold text-[#24194d]">
              Your Display Name (Host) <span aria-hidden="true">*</span>
            </label>
            <input
              id={hostNameId}
              name="display_name"
              type="text"
              required
              maxLength={30}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (errors.displayName) setErrors((p) => ({ ...p, displayName: undefined }));
              }}
              onBlur={() => {
                if (displayName.length > 0) validateField('displayName');
              }}
              placeholder="e.g. Elf Captain Chris"
              autoComplete="name"
              enterKeyHint="next"
              aria-invalid={errors.displayName ? 'true' : 'false'}
              aria-describedby={errors.displayName ? hostNameErrId : undefined}
              className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 text-[#24194d] placeholder:text-[#6b5ca5]/65"
            />
            {errors.displayName && (
              <p id={hostNameErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                {errors.displayName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={pinId} className="mb-1 block text-sm font-bold text-[#24194d]">
              Host 4-Digit PIN <span aria-hidden="true">*</span>
            </label>
            <span id={pinHintId} className="mb-1.5 block text-xs text-[#5b4b9a]">
              Lets you recover host access if you switch devices or clear your browser.
            </span>
            <div className="flex items-center gap-2">
              <input
                id={pinId}
                name="pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (errors.pin) setErrors((p) => ({ ...p, pin: undefined }));
                }}
                onBlur={() => {
                  if (pin.length > 0) validateField('pin');
                }}
                placeholder="1225"
                autoComplete="off"
                enterKeyHint="done"
                aria-invalid={errors.pin ? 'true' : 'false'}
                aria-describedby={errors.pin ? `${pinHintId} ${pinErrId}` : pinHintId}
                className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 font-mono tracking-[0.35em] text-[#24194d]"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-pressed={showPin}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="font-condensed min-h-[48px] shrink-0 cursor-pointer rounded-2xl border-2 border-[#8b7fc7]/45 bg-[#f7f4fc] px-3.5 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase transition hover:bg-[#ede7f9]"
              >
                {showPin ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.pin && (
              <p id={pinErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
                {errors.pin}
              </p>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#d6403f]/45 bg-[#fff2f2] px-4 py-3 text-sm font-semibold text-[#991b1b]"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="font-condensed min-h-[50px] w-full cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-3 text-base font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#493b82] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {submitting ? 'Creating Room...' : 'Create Room & Enter Lobby'}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
