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
    bg: 'bg-[#ffc96b]/35',
    text: 'text-[#24194d]',
    border: 'border-[#e0a23b]',
  },
  'fun fact': {
    label: 'Fun Fact',
    bg: 'bg-[#8b7fc7]/22',
    text: 'text-[#24194d]',
    border: 'border-[#8b7fc7]/55',
  },
  'carol trivia': {
    label: 'Carol Trivia',
    bg: 'bg-[#f3c9d8]/65',
    text: 'text-[#24194d]',
    border: 'border-[#d6403f]/40',
  },
  'mini challenge': {
    label: 'Mini Challenge',
    bg: 'bg-[#2f6b4f]/15',
    text: 'text-[#1b4331]',
    border: 'border-[#2f6b4f]/45',
  },
  'recipe idea': {
    label: 'Recipe Idea',
    bg: 'bg-[#fbd9c0]/80',
    text: 'text-[#24194d]',
    border: 'border-[#e29f6d]',
  },
  'gift idea': {
    label: 'Gift Idea',
    bg: 'bg-[#d6403f]/15',
    text: 'text-[#7f1d1d]',
    border: 'border-[#d6403f]/40',
  },
  'party game tip': {
    label: 'Party Game Tip',
    bg: 'bg-[#5b4b9a]/18',
    text: 'text-[#24194d]',
    border: 'border-[#5b4b9a]/45',
  },
};

/**
 * Native `<dialog>` displaying the opened Advent surprise in the winter dusk palette.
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
      className="w-full max-w-md rounded-3xl text-[#24194d] shadow-[0_24px_70px_rgba(36,25,77,0.55)]"
    >
      {entry && badge && (
        <div className="relative overflow-hidden rounded-3xl border-2 border-white/85 bg-gradient-to-b from-white via-[#fdf6fb] to-[#fbd9c0]/65 p-6 sm:p-7">
          {/* Top festive stripe */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2"
            style={{
              background:
                'repeating-linear-gradient(135deg, #5b4b9a 0 12px, #ffc96b 12px 24px, #d6403f 24px 36px)',
            }}
          />

          <div className="mt-1 flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-condensed inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-[#5b4b9a] px-3.5 text-base font-bold tracking-wider text-white uppercase shadow">
                Dec {entry.day}
              </span>
              <span
                className={`font-condensed inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wider uppercase ${badge.bg} ${badge.text} ${badge.border}`}
              >
                {badge.label}
              </span>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              aria-label="Close surprise"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#5b4b9a] text-white shadow-md transition hover:bg-[#493b82]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <h1 id={titleId} className="font-script mt-5 text-2xl text-[#24194d] sm:text-3xl">
            {entry.title}
          </h1>

          <p className="mt-3 text-base font-semibold leading-relaxed text-[#3b2d73]">
            {entry.body}
          </p>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#8b7fc7]/25 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canPrev}
                onClick={() => entry && onSelectDay?.(entry.day - 1)}
                className="font-condensed min-h-[44px] cursor-pointer rounded-full border border-[#8b7fc7]/45 bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#3b2d73] uppercase transition hover:bg-[#f3c9d8]/35 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prev Day
              </button>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => entry && onSelectDay?.(entry.day + 1)}
                className="font-condensed min-h-[44px] cursor-pointer rounded-full border border-[#8b7fc7]/45 bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#3b2d73] uppercase transition hover:bg-[#f3c9d8]/35 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next Day
              </button>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="font-condensed min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow-md transition hover:bg-[#493b82]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
