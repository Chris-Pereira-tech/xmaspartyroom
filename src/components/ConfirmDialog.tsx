import { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Accessible native `<dialog>` confirmation modal following modern dialog guidelines:
 * `showModal()`, `closedby="any"` + pointer light-dismiss fallback, `autoFocus` on the
 * safe Cancel button for destructive actions, and `returnValue` reset on close.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !busy) {
        dialog.close('cancel');
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [busy]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
      onCancel={(e) => {
        if (busy) {
          e.preventDefault();
        }
      }}
      {...({ closedby: busy ? 'none' : 'any' } as Record<string, string>)}
      className="w-full max-w-md rounded-3xl text-[#24194d] shadow-[0_24px_70px_rgba(36,25,77,0.55)]"
    >
      <div className="rounded-3xl border-2 border-white/90 bg-white p-6">
        <h1 id={titleId} className="font-script text-2xl text-[#24194d]">
          {title}
        </h1>
        <p id={descId} className="mt-2 text-sm leading-relaxed text-[#4a3b86]">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            autoFocus={destructive}
            disabled={busy}
            onClick={() => dialogRef.current?.close('cancel')}
            className="font-condensed min-h-[44px] cursor-pointer rounded-full border border-[#8b7fc7]/45 bg-white px-5 py-2 text-sm font-bold tracking-wider text-[#3b2d73] uppercase transition hover:bg-[#f7f4fc] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            autoFocus={!destructive}
            disabled={busy}
            onClick={onConfirm}
            className={`font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow-md transition disabled:opacity-60 ${
              destructive
                ? 'bg-[#d6403f] hover:bg-[#b83231]'
                : 'bg-[#5b4b9a] hover:bg-[#493b82]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
