import type { SeasonPhase } from '../hooks/useChristmasDate';

interface ChristmasTrackerProps {
  day: number;
  phase: SeasonPhase;
}

/**
 * Dotted wavy "Christmas tracker" strip from Dec 1 to Dec 25
 * with a gift/sleigh marker placed at today's position along the wave.
 */
export function ChristmasTracker({ day, phase }: ChristmasTrackerProps) {
  const progress =
    phase === 'before-december'
      ? 0
      : phase === 'after-christmas' || phase === 'christmas-day'
      ? 1
      : Math.max(0, Math.min(1, (day - 1) / 24));

  // Compute marker position along the gentle SVG sine wave (viewBox 0 0 600 72)
  const startX = 48;
  const endX = 552;
  const markerX = startX + (endX - startX) * progress;
  const markerY = 36 + Math.sin(progress * Math.PI * 5) * 9;

  const statusLabel =
    phase === 'before-december'
      ? 'Sleigh departs Dec 1'
      : phase === 'christmas-day'
      ? 'Arrived: Dec 25!'
      : phase === 'after-christmas'
      ? 'Journey complete!'
      : `Today: Dec ${day} (${Math.round(progress * 100)}%)`;

  return (
    <div
      aria-label={`Christmas tracker: ${statusLabel}`}
      className="mt-6 rounded-3xl border border-white/80 bg-white/55 px-4 py-4 shadow-sm backdrop-blur-md sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-wider text-[#3b2d73] uppercase">
        <span className="font-condensed inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#5b4b9a] text-white"
          >
            1
          </span>
          Dec 1 · Kickoff
        </span>

        <span className="font-condensed rounded-full bg-[#5b4b9a] px-3 py-0.5 text-white">
          {statusLabel}
        </span>

        <span className="font-condensed inline-flex items-center gap-1.5">
          Dec 25 · Christmas
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#d6403f] text-white"
          >
            25
          </span>
        </span>
      </div>

      <div className="relative mt-2 w-full">
        <svg viewBox="0 0 600 78" className="h-16 w-full overflow-visible" aria-hidden="true">
          {/* Dotted wavy track */}
          <path
            d="M48,36 Q98,16 148,36 T248,36 T348,36 T448,36 T552,36"
            fill="none"
            stroke="#5b4b9a"
            strokeOpacity="0.48"
            strokeWidth="2.5"
            strokeDasharray="4 6"
            strokeLinecap="round"
          />

          {/* Completed glow trail up to markerX */}
          <line
            x1={startX}
            y1="36"
            x2={markerX}
            y2="36"
            stroke="#8b7fc7"
            strokeOpacity="0.22"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Endpoint nodes */}
          <circle cx={startX} cy="36" r="7" fill="#5b4b9a" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx={endX} cy="36" r="7" fill="#d6403f" stroke="#ffffff" strokeWidth="2.5" />

          {/* Moving Gift / Sleigh Marker at today's position */}
          <g transform={`translate(${markerX}, ${markerY})`}>
            <circle r="15" fill="#ffc96b" opacity="0.38" />
            <circle r="11" fill="#ffffff" stroke="#5b4b9a" strokeWidth="2.5" />
            {/* Tiny gift icon inside marker */}
            <rect x="-5.5" y="-3.5" width="11" height="8" rx="1.5" fill="#d6403f" />
            <rect x="-6.5" y="-5.5" width="13" height="3" rx="1" fill="#b82f2e" />
            <rect x="-1.2" y="-5.5" width="2.4" height="10" fill="#ffc96b" />
          </g>
        </svg>
      </div>
    </div>
  );
}
