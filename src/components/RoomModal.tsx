import { useEffect, useId, useRef, useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';

export type RoomModalMode = 'create' | 'join' | null;

interface RoomModalProps {
  mode: RoomModalMode;
  onClose: () => void;
  onSwitchMode: (nextMode: 'create' | 'join') => void;
}

/**
 * Native `<dialog>` modal for "Create a Room" / "Join with Code".
 * Uses `showModal()`, `closedby="any"` (with Safari pointer fallback),
 * Escape dismissal, and built-in browser focus containment & return.
 */
export function RoomModal({ mode, onClose, onSwitchMode }: RoomModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const hostInputId = useId();
  const codeInputId = useId();
  const hintId = useId();

  const [hostName, setHostName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  // Sync React `mode` with native top-layer `<dialog>`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mode) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mode]);

  // Light-dismiss fallback for browsers without `closedby` support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    setSubmittedNote(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      const cleanName = hostName.trim() || 'Santa Host';
      setSubmittedNote(
        `Ho ho! Rooms are launching soon. "${cleanName}'s Room" preview is ready—stay tuned for December magic!`
      );
    } else {
      const cleanCode = roomCode.trim().toUpperCase() || 'XMAS-25';
      setSubmittedNote(
        `Checking sleigh routes for room "${cleanCode}"... Live room joining is coming soon!`
      );
    }
  };

  const isCreate = mode === 'create';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="w-full max-w-md rounded-3xl text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-b from-slate-900 via-[#0d1d42] to-slate-950 p-6 sm:p-7">
        {/* Top decorative ribbon */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
              {APP_CONFIG.name} Preview
            </p>
            <h1 id={titleId} className="font-display mt-1 text-2xl font-bold text-white">
              {isCreate ? 'Create a Holiday Room' : 'Join with Room Code'}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-1">
          <button
            type="button"
            onClick={() => {
              setSubmittedNote(null);
              onSwitchMode('create');
            }}
            className={`min-h-[44px] cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold transition ${
              isCreate
                ? 'bg-rose-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Create a Room
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmittedNote(null);
              onSwitchMode('join');
            }}
            className={`min-h-[44px] cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold transition ${
              !isCreate
                ? 'bg-emerald-700 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Join with Code
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isCreate ? (
            <div>
              <label
                htmlFor={hostInputId}
                className="mb-1.5 block text-sm font-semibold text-slate-200"
              >
                Host Name
              </label>
              <input
                id={hostInputId}
                type="text"
                autoFocus
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="e.g. Elf Captain Chris"
                autoComplete="name"
                className="min-h-[46px] w-full rounded-xl border border-white/20 bg-slate-950/75 px-4 py-2.5 text-base text-white placeholder:text-slate-400"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor={codeInputId}
                className="mb-1.5 block text-sm font-semibold text-slate-200"
              >
                Room Code
              </label>
              <span id={hintId} className="mb-1.5 block text-xs text-slate-300/80">
                Enter the 6-character code from your party host.
              </span>
              <input
                id={codeInputId}
                type="text"
                autoFocus
                required
                aria-describedby={hintId}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g. XMAS26"
                maxLength={12}
                className="min-h-[46px] w-full rounded-xl border border-white/20 bg-slate-950/75 px-4 py-2.5 font-mono text-base tracking-widest text-amber-200 uppercase placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 placeholder:normal-case"
              />
            </div>
          )}

          {!isCreate && (
            <div>
              <label
                htmlFor={`${hostInputId}-guest`}
                className="mb-1.5 block text-sm font-semibold text-slate-200"
              >
                Your Nickname
              </label>
              <input
                id={`${hostInputId}-guest`}
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="e.g. Rudolph"
                autoComplete="nickname"
                className="min-h-[46px] w-full rounded-xl border border-white/20 bg-slate-950/75 px-4 py-2.5 text-base text-white placeholder:text-slate-400"
              />
            </div>
          )}

          {submittedNote && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-amber-300/40 bg-amber-400/15 p-3.5 text-sm leading-relaxed text-amber-100"
            >
              {submittedNote}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="font-display min-h-[44px] cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-5 py-2 text-sm font-bold text-slate-950 shadow-md transition hover:brightness-110"
            >
              {isCreate ? 'Preview Room Setup' : 'Preview Join'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
