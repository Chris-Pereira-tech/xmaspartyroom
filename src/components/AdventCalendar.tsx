import { useEffect, useState } from 'react';
import adventData from '../data/advent.json';
import { useChristmasDate, type CountdownParts } from '../hooks/useChristmasDate';
import { AdventModal, type AdventEntry } from './AdventModal';
import { ChristmasTracker } from './ChristmasTracker';

interface AdventCalendarProps {
  prefersReducedMotion: boolean;
}

const ENTRIES = adventData as AdventEntry[];

const TILE_THEMES = [
  { bg: 'from-[#5b4b9a] to-[#7c6cc4]', ribbon: 'bg-[#ffc96b]', border: 'border-white/80' },
  { bg: 'from-[#8b7fc7] to-[#6b5cb0]', ribbon: 'bg-[#f3c9d8]', border: 'border-white/80' },
  { bg: 'from-[#6d59a8] to-[#9b7bc4]', ribbon: 'bg-[#ffc96b]', border: 'border-white/80' },
  { bg: 'from-[#705ba9] to-[#5b4b9a]', ribbon: 'bg-[#fbd9c0]', border: 'border-white/80' },
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function CountdownTiles({ parts }: { parts: CountdownParts }) {
  const units = [
    { label: 'Days', value: String(parts.days) },
    { label: 'Hours', value: pad2(parts.hours) },
    { label: 'Mins', value: pad2(parts.minutes) },
    { label: 'Secs', value: pad2(parts.seconds) },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
      {units.map((unit) => (
        <div
          key={unit.label}
          className="flex flex-col items-center rounded-2xl border border-white/80 bg-white/80 px-2.5 py-2.5 shadow-sm backdrop-blur-md sm:px-4 sm:py-3"
        >
          <span className="font-condensed text-2xl font-bold text-[#5b4b9a] tabular-nums sm:text-3xl">
            {unit.value}
          </span>
          <span className="font-condensed mt-0.5 text-[11px] font-semibold tracking-wider text-[#3b2d73] uppercase sm:text-xs">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Interactive 25-day December Advent Calendar restyled in the dreamy winter dusk palette,
 * paired with the Christmas Tracker strip above the grid.
 * Preserves existing date logic, ?date= override, and midnight refresh.
 */
export function AdventCalendar({ prefersReducedMotion }: AdventCalendarProps) {
  const {
    isOverride,
    overrideRaw,
    day: currentDay,
    phase,
    countdownToChristmas,
    countdownToDec1,
    getDoorStatus,
  } = useChristmasDate();

  const [flippedDays, setFlippedDays] = useState<Set<number>>(() => new Set());
  const [shakingDay, setShakingDay] = useState<number | null>(null);
  const [lockedTooltipDay, setLockedTooltipDay] = useState<number | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AdventEntry | null>(null);

  useEffect(() => {
    if (lockedTooltipDay === null) return;
    const t = window.setTimeout(() => setLockedTooltipDay(null), 2200);
    return () => window.clearTimeout(t);
  }, [lockedTooltipDay]);

  useEffect(() => {
    if (shakingDay === null) return;
    const t = window.setTimeout(() => setShakingDay(null), 460);
    return () => window.clearTimeout(t);
  }, [shakingDay]);

  const maxUnlockedDay =
    phase === 'before-december'
      ? 0
      : phase === 'after-christmas'
      ? 25
      : Math.min(25, currentDay);

  const handleDoorTap = (entry: AdventEntry) => {
    const status = getDoorStatus(entry.day);
    if (status === 'locked') {
      setShakingDay(entry.day);
      setLockedTooltipDay(entry.day);
      return;
    }

    setLockedTooltipDay(null);
    const alreadyFlipped = status === 'opened' || flippedDays.has(entry.day);

    if (!alreadyFlipped) {
      setFlippedDays((prev) => new Set(prev).add(entry.day));
      if (prefersReducedMotion) {
        setSelectedEntry(entry);
      } else {
        window.setTimeout(() => {
          setSelectedEntry(entry);
        }, 360);
      }
    } else {
      setSelectedEntry(entry);
    }
  };

  const resetDateOverride = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('date');
    window.location.assign(url.toString());
  };

  return (
    <section
      id="advent-calendar"
      aria-labelledby="advent-heading"
      className="relative z-20 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-20"
    >
      <div className="rounded-[2rem] border-2 border-white/80 bg-white/65 p-5 shadow-[0_24px_75px_rgba(36,25,77,0.2)] backdrop-blur-xl sm:p-8 lg:p-10">
        {/* Header & Live Countdown */}
        <div className="flex flex-col items-center justify-between gap-6 border-b border-[#5b4b9a]/15 pb-7 text-center lg:flex-row lg:text-left">
          <div className="max-w-xl">
            <span className="font-condensed inline-flex items-center gap-2 rounded-full bg-[#5b4b9a] px-3.5 py-1 text-xs font-semibold tracking-widest text-white uppercase">
              December Advent Calendar
            </span>

            <h2
              id="advent-heading"
              className="font-script mt-3 text-3xl text-[#24194d] sm:text-4xl"
            >
              25 Days of Cozy Surprises
            </h2>

            {phase === 'before-december' && (
              <p className="mt-2 text-sm font-semibold text-[#3b2d73] sm:text-base">
                The sleigh is still warming up! All 25 gift doors unlock one by one starting December 1.
              </p>
            )}
            {phase === 'advent' && (
              <p className="mt-2 text-sm font-semibold text-[#3b2d73] sm:text-base">
                A new holiday joke, trivia, recipe, or party challenge unlocks automatically every day at midnight.
              </p>
            )}
            {phase === 'christmas-day' && (
              <p className="mt-2 text-base font-bold text-[#d6403f]">
                Merry Christmas! Door 25 is unlocked today—open the grand finale surprise!
              </p>
            )}
            {phase === 'after-christmas' && (
              <p className="mt-2 text-base font-bold text-[#2f6b4f]">
                Merry Christmas! All 25 Advent doors are open—revisit any festive surprise below.
              </p>
            )}

            {isOverride && overrideRaw && (
              <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-full border border-[#5b4b9a]/35 bg-[#ffc96b]/45 px-3.5 py-1 text-xs font-bold text-[#24194d]">
                <span>
                  Date preview: <span className="font-mono">{overrideRaw}</span>
                </span>
                <button
                  type="button"
                  onClick={resetDateOverride}
                  className="cursor-pointer underline decoration-[#5b4b9a] underline-offset-2 hover:text-[#5b4b9a]"
                >
                  Reset to real date
                </button>
              </div>
            )}
          </div>

          {/* Live Countdown Box */}
          <div className="w-full max-w-sm shrink-0">
            {phase === 'christmas-day' ? (
              <div className="rounded-3xl border-2 border-[#ffc96b] bg-gradient-to-br from-[#5b4b9a] via-[#8b7fc7] to-[#f3c9d8] p-5 text-center text-white shadow-md">
                <p className="font-script text-2xl sm:text-3xl">Merry Christmas!</p>
                <p className="mt-1 text-sm font-semibold text-white/95">
                  Today is December 25 — let the festivities begin!
                </p>
              </div>
            ) : phase === 'before-december' ? (
              <div>
                <p className="font-condensed mb-2 text-center text-xs font-bold tracking-wider text-[#5b4b9a] uppercase lg:text-left">
                  {countdownToDec1.days} {countdownToDec1.days === 1 ? 'day' : 'days'} until Door 1 opens ({countdownToChristmas.days} days until Christmas)
                </p>
                <CountdownTiles parts={countdownToDec1} />
              </div>
            ) : (
              <div>
                <p className="font-condensed mb-2 text-center text-xs font-bold tracking-wider text-[#5b4b9a] uppercase lg:text-left">
                  {phase === 'after-christmas'
                    ? `${countdownToChristmas.days} days until next Christmas`
                    : `${countdownToChristmas.days} ${countdownToChristmas.days === 1 ? 'day' : 'days'} until Christmas`}
                </p>
                <CountdownTiles parts={countdownToChristmas} />
              </div>
            )}
          </div>
        </div>

        {/* Christmas Tracker Strip */}
        <ChristmasTracker day={currentDay} phase={phase} />

        {/* Celebratory Banner for Dec 25 / Post-Dec 25 */}
        {(phase === 'christmas-day' || phase === 'after-christmas') && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#ffc96b] bg-[#fff5dc]/90 px-4 py-3 text-center text-sm font-bold text-[#24194d]"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-[#d6403f]">
              <path d="M12 2l2.6 5.5 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.4 8.4l6-.9L12 2z" />
            </svg>
            <span>
              {phase === 'christmas-day'
                ? 'Merry Christmas! Every single Advent door is ready for you today.'
                : 'Merry Christmas! All 25 Advent surprises remain unlocked for the holiday season.'}
            </span>
          </div>
        )}

        {/* 25-Door Festive Grid: 3 cols mobile -> 4 cols tablet -> 5 cols desktop */}
        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5">
          {ENTRIES.map((entry) => {
            const status = getDoorStatus(entry.day);
            const isLocked = status === 'locked';
            const isToday = status === 'today';
            const isOpen = status === 'opened' || (isToday && flippedDays.has(entry.day));
            const theme = TILE_THEMES[(entry.day - 1) % TILE_THEMES.length];
            const isShaking = shakingDay === entry.day;
            const showTooltip = lockedTooltipDay === entry.day;

            const ariaLabel = isLocked
              ? `Door ${entry.day}, opens December ${entry.day}, locked`
              : isToday && !isOpen
              ? `Door ${entry.day}, today's surprise, tap to open`
              : `Door ${entry.day}, opened: ${entry.title}`;

            return (
              <div key={entry.day} className="door-perspective relative">
                {/* Locked Tooltip */}
                {showTooltip && (
                  <div
                    role="status"
                    className="pointer-events-none absolute -top-10 left-1/2 z-30 -translate-x-1/2 rounded-full border-2 border-white bg-[#24194d] px-3 py-1 text-xs font-bold whitespace-nowrap text-[#ffc96b] shadow-lg"
                  >
                    Opens on Dec {entry.day}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleDoorTap(entry)}
                  aria-label={ariaLabel}
                  className={`group relative block min-h-[118px] w-full cursor-pointer rounded-2xl text-left transition-transform focus-visible:outline-[#ffc96b] sm:min-h-[126px] ${
                    isShaking ? 'animate-door-shake' : ''
                  } ${isToday && !isOpen ? 'animate-today-glow' : ''}`}
                >
                  <div
                    className={`door-card-inner relative h-full min-h-[118px] w-full sm:min-h-[126px] ${
                      isOpen ? 'is-flipped' : ''
                    }`}
                  >
                    {/* Front Face: Soft Glowing Gift Tile (Locked or Today unopened) */}
                    <div
                      className={`door-face absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-2xl border-2 p-2.5 shadow-md ${
                        isLocked
                          ? 'border-[#8b7fc7]/35 bg-gradient-to-br from-[#ece7f8]/85 to-[#dfd6f3]/80 text-[#3b2d73]'
                          : `bg-gradient-to-br ${theme.bg} ${theme.border} text-white`
                      }`}
                    >
                      {!isLocked && (
                        <>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-0 left-1/2 w-2.5 -translate-x-1/2 opacity-45 ${theme.ribbon}`}
                          />
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 opacity-45 ${theme.ribbon}`}
                          />
                        </>
                      )}

                      <div className="relative z-10 flex w-full items-center justify-between">
                        <span
                          className={`font-condensed text-lg font-bold sm:text-xl ${
                            isLocked ? 'text-[#3b2d73]' : 'text-white drop-shadow'
                          }`}
                        >
                          {entry.day}
                        </span>

                        {isLocked ? (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="h-4 w-4 text-[#5b4b9a]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                          >
                            <rect x="5" y="11" width="14" height="10" rx="2" />
                            <path d="M8 11V7a4 4 0 018 0v4" />
                          </svg>
                        ) : (
                          <span className="font-condensed rounded-full bg-[#ffc96b] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#24194d] uppercase shadow">
                            Today!
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 my-auto flex flex-col items-center text-center">
                        {isLocked ? (
                          <span className="font-condensed text-xs font-semibold tracking-wide text-[#5b4b9a] uppercase">
                            Dec {entry.day}
                          </span>
                        ) : (
                          <div className="flex flex-col items-center">
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#ffc96b] drop-shadow">
                              <span className="font-script -rotate-3">Open me!</span>
                              <svg aria-hidden="true" viewBox="0 0 20 18" className="h-3.5 w-4">
                                <path
                                  d="M2,3 Q11,3 14,14"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.1"
                                  strokeLinecap="round"
                                />
                                <path
                                  d="M10,11 L14,15 L17,10"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.1"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                            <span className="font-condensed text-xs font-bold tracking-wider text-white uppercase drop-shadow sm:text-sm">
                              Tap to open!
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Back Face: Opened Soft Dusk Gift Tile */}
                    <div
                      className={`door-face door-face-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border-2 p-2 shadow-sm sm:p-2.5 ${
                        isToday
                          ? 'border-[#ffc96b] bg-gradient-to-br from-[#fff5dc] via-[#fde8ee] to-[#fbd9c0]'
                          : 'border-white/90 bg-gradient-to-br from-white/95 via-[#f5effc]/95 to-[#f3c9d8]/55'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-condensed inline-flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#5b4b9a] px-1.5 text-xs font-bold text-white">
                          {entry.day}
                        </span>
                        <span
                          className={`font-condensed text-[10px] font-bold tracking-wider uppercase ${
                            isToday ? 'text-[#d6403f]' : 'text-[#2f6b4f]'
                          }`}
                        >
                          {isToday ? 'Today' : 'Open'}
                        </span>
                      </div>

                      <p className="my-auto line-clamp-2 overflow-hidden text-[11px] leading-[1.25] font-extrabold text-[#24194d] sm:text-sm">
                        {entry.title}
                      </p>

                      <span className="font-condensed block truncate text-[10px] font-semibold tracking-wide text-[#5b4b9a] uppercase sm:text-[11px]">
                        {entry.type} →
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <AdventModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onSelectDay={(day) => {
          const next = ENTRIES.find((e) => e.day === day);
          if (next) setSelectedEntry(next);
        }}
        maxUnlockedDay={maxUnlockedDay}
      />
    </section>
  );
}
