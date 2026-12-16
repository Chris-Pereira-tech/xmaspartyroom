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
 * Restyled in the winter-dusk lavender/violet/peach palette while preserving
 * native `showModal()`, `closedby="any"` + fallback, and focus behavior.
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
      className="w-full max-w-md rounded-3xl text-[#24194d] shadow-[0_24px_70px_rgba(36,25,77,0.55)]"
    >
      <div className="relative overflow-hidden rounded-3xl border-2 border-white/85 bg-gradient-to-b from-white via-[#faf5ff] to-[#fbd9c0]/65 p-6 sm:p-7">
        {/* Top festive dusk ribbon */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#5b4b9a] via-[#ffc96b] to-[#d6403f]"
        />

        <div className="mt-1 flex items-start justify-between gap-4">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
              {APP_CONFIG.name} Preview
            </p>
            <h1 id={titleId} className="font-script mt-1 text-2xl text-[#24194d] sm:text-3xl">
              {isCreate ? 'Create a Holiday Room' : 'Join with Room Code'}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#5b4b9a] text-white shadow-md transition hover:bg-[#493b82]"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-full border border-[#8b7fc7]/35 bg-[#8b7fc7]/15 p-1">
          <button
            type="button"
            onClick={() => {
              setSubmittedNote(null);
              onSwitchMode('create');
            }}
            className={`font-condensed min-h-[42px] cursor-pointer rounded-full px-3 py-2 text-sm font-bold tracking-wider uppercase transition ${
              isCreate
                ? 'bg-[#5b4b9a] text-white shadow'
                : 'text-[#3b2d73] hover:text-[#24194d]'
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
            className={`font-condensed min-h-[42px] cursor-pointer rounded-full px-3 py-2 text-sm font-bold tracking-wider uppercase transition ${
              !isCreate
                ? 'bg-[#2f6b4f] text-white shadow'
                : 'text-[#3b2d73] hover:text-[#24194d]'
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
                className="mb-1.5 block text-sm font-bold text-[#24194d]"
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
                className="min-h-[46px] w-full rounded-2xl border-2 border-[#8b7fc7]/45 bg-white px-4 py-2.5 text-base text-[#24194d] placeholder:text-[#6b5ca5]/70"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor={codeInputId}
                className="mb-1.5 block text-sm font-bold text-[#24194d]"
              >
                Room Code
              </label>
              <span id={hintId} className="mb-1.5 block text-xs font-medium text-[#4a3b86]">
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
                className="min-h-[46px] w-full rounded-2xl border-2 border-[#8b7fc7]/45 bg-white px-4 py-2.5 font-mono text-base tracking-widest text-[#5b4b9a] uppercase placeholder:font-sans placeholder:tracking-normal placeholder:text-[#6b5ca5]/70 placeholder:normal-case"
              />
            </div>
          )}

          {!isCreate && (
            <div>
              <label
                htmlFor={`${hostInputId}-guest`}
                className="mb-1.5 block text-sm font-bold text-[#24194d]"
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
                className="min-h-[46px] w-full rounded-2xl border-2 border-[#8b7fc7]/45 bg-white px-4 py-2.5 text-base text-[#24194d] placeholder:text-[#6b5ca5]/70"
              />
            </div>
          )}

          {submittedNote && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[#ffc96b] bg-[#fff5dc] p-3.5 text-sm font-semibold leading-relaxed text-[#24194d]"
            >
              {submittedNote}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="font-condensed min-h-[44px] cursor-pointer rounded-full border border-[#8b7fc7]/45 bg-white px-5 py-2 text-sm font-bold tracking-wider text-[#3b2d73] uppercase transition hover:bg-[#f3c9d8]/35"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#493b82]"
            >
              {isCreate ? 'Preview Room Setup' : 'Preview Join'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
