import { useEffect, useId, useRef, useState } from 'react';
import { ensureAnonymousSession, getErrorMessage, supabase } from '../lib/supabase';
import {
  isValidRoomCode,
  normalizeRoomCode,
  validateDisplayName,
  validatePin,
} from '../lib/roomValidation';
import type { JoinOrRecoverResult, RoomPreview } from '../types/room';

interface JoinRoomFormProps {
  initialCode?: string;
  lockCode?: boolean;
  onSuccess: (code: string, result: JoinOrRecoverResult) => void;
  title?: string;
  subtitle?: string;
}

export function JoinRoomForm({
  initialCode = '',
  lockCode = false,
  onSuccess,
  title = 'Join with Room Code',
  subtitle = 'Enter your party code, name, and a 4-digit PIN (or enter your existing name + PIN to recover your spot).',
}: JoinRoomFormProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const codeId = useId();
  const codeHintId = useId();
  const codeErrId = useId();
  const nameId = useId();
  const nameHintId = useId();
  const nameErrId = useId();
  const pinId = useId();
  const pinHintId = useId();
  const pinErrId = useId();

  const [code, setCode] = useState(() => normalizeRoomCode(initialCode));
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [previewState, setPreviewState] = useState<{
    forCode: string;
    room: RoomPreview | null;
  } | null>(null);

  const [fieldErrors, setFieldErrors] = useState<{ code?: string; name?: string; pin?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeCode = lockCode ? normalizeRoomCode(initialCode) : code;

  useEffect(() => {
    let active = true;
    const normalized = normalizeRoomCode(activeCode);
    if (!isValidRoomCode(normalized)) {
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc('get_room_preview_by_code', {
          p_code: normalized,
        });
        if (!active) return;
        if (error) {
          setPreviewState(null);
          return;
        }
        const row = Array.isArray(data) ? (data[0] as RoomPreview | undefined) : undefined;
        setPreviewState({ forCode: normalized, room: row ?? null });
      } catch {
        if (active) {
          setPreviewState(null);
        }
      }
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeCode]);

  const preview =
    previewState && previewState.forCode === activeCode && isValidRoomCode(activeCode)
      ? previewState.room
      : null;
  const previewChecked = Boolean(
    previewState && previewState.forCode === activeCode && isValidRoomCode(activeCode)
  );

  const validateSingle = (field: 'code' | 'name' | 'pin') => {
    if (field === 'code') {
      const normalized = normalizeRoomCode(activeCode);
      const err = !isValidRoomCode(normalized)
        ? 'Enter a 6-character code (letters A–Z excluding O/I, digits 2–9).'
        : undefined;
      setFieldErrors((prev) => ({ ...prev, code: err }));
      return err;
    }
    if (field === 'name') {
      const err = validateDisplayName(displayName) ?? undefined;
      setFieldErrors((prev) => ({ ...prev, name: err }));
      return err;
    }
    const err = validatePin(pin) ?? undefined;
    setFieldErrors((prev) => ({ ...prev, pin: err }));
    return err;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const codeErr = validateSingle('code');
    const nameErr = validateSingle('name');
    const pinErr = validateSingle('pin');

    if (codeErr || nameErr || pinErr) {
      const firstBadId = codeErr ? codeId : nameErr ? nameId : pinId;
      document.getElementById(firstBadId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await ensureAnonymousSession();
      const normalizedCode = normalizeRoomCode(activeCode);
      const { data, error } = await supabase.rpc('join_or_recover_room', {
        p_code: normalizedCode,
        p_display_name: displayName.trim(),
        p_pin: pin.trim(),
      });

      if (error) {
        throw error;
      }

      const result = (data ?? {}) as JoinOrRecoverResult;
      if (!result.ok) {
        setSubmitError(result.error || 'Could not join that room. Please try again.');
        return;
      }

      onSuccess(result.code || normalizedCode, result);
    } catch (err) {
      setSubmitError(
        getErrorMessage(err, 'Network error while joining room. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border-2 border-white/85 bg-white/95 p-6 text-[#24194d] shadow-[0_20px_60px_rgba(36,25,77,0.32)] sm:p-7">
      <div className="mb-5">
        <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
          Guest Check-In &amp; Recovery
        </p>
        <h1 className="font-script mt-1 text-3xl text-[#24194d]">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4a3b86]">{subtitle}</p>
      </div>

      {preview && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-2xl border border-[#2f6b4f]/30 bg-[#eef8f2] px-4 py-3 text-sm text-[#1e4d37]"
        >
          <p className="font-bold">Room found: {preview.name}</p>
          <p className="text-xs opacity-90">
            Status:{' '}
            {preview.status === 'lobby'
              ? 'Open in Lobby'
              : preview.status === 'drawn'
              ? 'Secret Santa Drawn (existing guests can recover with PIN)'
              : 'Closed (album & details available to existing guests)'}
          </p>
        </div>
      )}

      {previewChecked && !preview && isValidRoomCode(activeCode) && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-2xl border border-[#d6403f]/35 bg-[#fff2f2] px-4 py-3 text-sm font-semibold text-[#991b1b]"
        >
          No room matches code <span className="font-mono">{activeCode}</span>. Double-check the 6 characters.
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor={codeId} className="mb-1 block text-sm font-bold text-[#24194d]">
            Room Code <span aria-hidden="true">*</span>
          </label>
          <span id={codeHintId} className="mb-1.5 block text-xs text-[#5b4b9a]">
            6 characters (no 0, O, 1, or I).
          </span>
          <input
            id={codeId}
            name="code"
            type="text"
            required
            readOnly={lockCode}
            value={activeCode}
            onChange={(e) => {
              if (lockCode) return;
              setCode(normalizeRoomCode(e.target.value));
              if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: undefined }));
            }}
            onBlur={() => {
              if (activeCode.length > 0) validateSingle('code');
            }}
            placeholder="e.g. XMAS25"
            maxLength={6}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={fieldErrors.code ? 'true' : 'false'}
            aria-describedby={fieldErrors.code ? `${codeHintId} ${codeErrId}` : codeHintId}
            className={`xmas-input w-full rounded-2xl border-2 px-4 py-2.5 font-mono text-base tracking-widest uppercase ${
              lockCode
                ? 'border-[#8b7fc7]/35 bg-[#f7f4fc] text-[#5b4b9a]'
                : 'border-[#8b7fc7]/55 bg-white text-[#24194d]'
            }`}
          />
          {fieldErrors.code && (
            <p id={codeErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
              {fieldErrors.code}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={nameId} className="mb-1 block text-sm font-bold text-[#24194d]">
            Your Display Name <span aria-hidden="true">*</span>
          </label>
          <span id={nameHintId} className="mb-1.5 block text-xs text-[#5b4b9a]">
            1–30 characters. Use the exact same name if recovering on another device.
          </span>
          <input
            id={nameId}
            name="display_name"
            type="text"
            required
            maxLength={30}
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
            }}
            onBlur={() => {
              if (displayName.length > 0) validateSingle('name');
            }}
            placeholder="e.g. Rudolph"
            autoComplete="nickname"
            enterKeyHint="next"
            aria-invalid={fieldErrors.name ? 'true' : 'false'}
            aria-describedby={fieldErrors.name ? `${nameHintId} ${nameErrId}` : nameHintId}
            className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/55 bg-white px-4 py-2.5 text-[#24194d] placeholder:text-[#6b5ca5]/65"
          />
          {fieldErrors.name && (
            <p id={nameErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={pinId} className="mb-1 block text-sm font-bold text-[#24194d]">
            4-Digit PIN <span aria-hidden="true">*</span>
          </label>
          <span id={pinHintId} className="mb-1.5 block text-xs text-[#5b4b9a]">
            Choose 4 digits to protect &amp; recover your spot (stored hashed).
          </span>
          <div className="relative flex items-center gap-2">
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
                if (fieldErrors.pin) setFieldErrors((p) => ({ ...p, pin: undefined }));
              }}
              onBlur={() => {
                if (pin.length > 0) validateSingle('pin');
              }}
              placeholder="1225"
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={fieldErrors.pin ? 'true' : 'false'}
              aria-describedby={fieldErrors.pin ? `${pinHintId} ${pinErrId}` : pinHintId}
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
          {fieldErrors.pin && (
            <p id={pinErrId} className="mt-1 text-xs font-semibold text-[#b91c1c]">
              {fieldErrors.pin}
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
          className="font-condensed min-h-[50px] w-full cursor-pointer rounded-full border-2 border-white bg-[#2f6b4f] px-6 py-3 text-base font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#25573f] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? 'Entering Room...' : 'Enter Room'}
        </button>
      </form>
    </div>
  );
}
