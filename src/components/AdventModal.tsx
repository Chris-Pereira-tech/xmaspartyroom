import { useEffect, useId, useRef } from 'react';

export interface AdventEntry {
  day: number;
  type:
    | 'joke'
    | 'fun fact'
    | 'carol trivia'
    | 'mini challenge'
    | 'recipe idea'
    | 'gift idea'
    | 'party game tip';
  title: string;
  body: string;
}

interface AdventModalProps {
  entry: AdventEntry | null;
  onClose: () => void;
  onSelectDay?: (day: number) => void;
  maxUnlockedDay: number;
}

const TYPE_STYLES: Record<
  AdventEntry['type'],
  { label: string; bg: string; text: string; border: string }
> = {
  joke: {
    label: 'Holiday Joke',
    bg: 'bg-amber-400/20',
    text: 'text-amber-200',
    border: 'border-amber-300/40',
  },
  'fun fact': {
    label: 'Fun Fact',
    bg: 'bg-sky-400/20',
    text: 'text-sky-200',
    border: 'border-sky-300/40',
  },
  'carol trivia': {
    label: 'Carol Trivia',
    bg: 'bg-fuchsia-400/20',
    text: 'text-fuchsia-200',
    border: 'border-fuchsia-300/40',
  },
  'mini challenge': {
    label: 'Mini Challenge',
    bg: 'bg-emerald-400/20',
    text: 'text-emerald-200',
    border: 'border-emerald-300/40',
  },
  'recipe idea': {
    label: 'Recipe Idea',
    bg: 'bg-orange-400/20',
    text: 'text-orange-200',
    border: 'border-orange-300/40',
  },
  'gift idea': {
    label: 'Gift Idea',
    bg: 'bg-rose-400/20',
    text: 'text-rose-200',
    border: 'border-rose-300/40',
  },
  'party game tip': {
    label: 'Party Game Tip',
    bg: 'bg-indigo-400/20',
    text: 'text-indigo-200',
    border: 'border-indigo-300/40',
  },
};

/**
 * Native `<dialog>` displaying the opened Advent surprise for December 1-25.
 */
export function AdventModal({
  entry,
  onClose,
  onSelectDay,
  maxUnlockedDay,
}: AdventModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (entry) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [entry]);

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
    onClose();
  };

  const badge = entry ? TYPE_STYLES[entry.type] : null;
  const canPrev = Boolean(entry && entry.day > 1 && onSelectDay);
  const canNext = Boolean(entry && entry.day < maxUnlockedDay && onSelectDay);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="w-full max-w-md rounded-3xl text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.78)]"
    >
      {entry && badge && (
        <div className="relative overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#132554] via-[#0d1a3d] to-[#081028] p-6 sm:p-7">
          {/* Festive Candy Stripe Top */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2"
            style={{
              background:
                'repeating-linear-gradient(135deg, #e11d48 0 12px, #f8fafc 12px 24px, #16a34a 24px 36px)',
            }}
          />

          <div className="mt-1 flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display inline-flex h-10 min-w-10 items-center justify-center rounded-xl bg-amber-400 px-2.5 text-lg font-bold text-slate-950 shadow">
                Dec {entry.day}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badge.bg} ${badge.text} ${badge.border}`}
              >
                {badge.label}
              </span>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              aria-label="Close surprise"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <h1 id={titleId} className="font-display mt-5 text-2xl font-bold text-white sm:text-3xl">
            {entry.title}
          </h1>

          <p className="mt-3 text-base leading-relaxed text-slate-200">
            {entry.body}
          </p>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canPrev}
                onClick={() => entry && onSelectDay?.(entry.day - 1)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
              >
                Prev Day
              </button>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => entry && onSelectDay?.(entry.day + 1)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
              >
                Next Day
              </button>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="font-display min-h-[44px] cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-300"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
