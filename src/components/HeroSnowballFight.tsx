import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { APP_CONFIG } from '../config/appConfig';
import { GummyCharacter, type GummyColor, type GummyPose } from './GummyCharacter';

interface HeroSnowballFightProps {
  prefersReducedMotion: boolean;
  isPageHidden: boolean;
  onOpenRoomModal: (mode: 'create' | 'join') => void;
}

interface PoofBurst {
  id: number;
  xPercent: number;
  yPercent: number;
  isPixelCoords?: boolean;
  px?: number;
  py?: number;
  size: 'sm' | 'lg';
}

interface ActiveThrow {
  id: number;
  from: GummyColor;
  phase: 'windup' | 'flying' | 'impact';
}

const POOF_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

/**
 * Full-viewport Hero section featuring the interactive Gummy Snowball Fight,
 * headline, CTA buttons, and tap-anywhere snow poofs.
 */
export function HeroSnowballFight({
  prefersReducedMotion,
  isPageHidden,
  onOpenRoomModal,
}: HeroSnowballFightProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollY } = useScroll();
  const hillsParallaxY = useTransform(scrollY, [0, 700], [0, prefersReducedMotion ? 0 : 75]);
  const pinesParallaxY = useTransform(scrollY, [0, 700], [0, prefersReducedMotion ? 0 : 35]);

  const [activeThrow, setActiveThrow] = useState<ActiveThrow | null>(null);
  const [poofs, setPoofs] = useState<PoofBurst[]>([]);
  const nextTurnRef = useRef<GummyColor>('red');
  const seqIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const spawnPoof = useCallback(
    (burst: Omit<PoofBurst, 'id'>) => {
      const id = seqIdRef.current++;
      setPoofs((prev) => [...prev.slice(-8), { ...burst, id }]);
      const t = window.setTimeout(() => {
        setPoofs((prev) => prev.filter((p) => p.id !== id));
      }, 650);
      timersRef.current.push(t);
    },
    []
  );

  const triggerThrow = useCallback(
    function runThrow(from: GummyColor, scheduleFollowUp: boolean) {
      clearTimers();

      if (prefersReducedMotion || isPageHidden) {
        // Static accessible feedback without continuous motion
        spawnPoof({
          xPercent: from === 'red' ? 80 : 20,
          yPercent: 54,
          size: 'lg',
        });
        return;
      }

      const throwId = seqIdRef.current++;
      const target: GummyColor = from === 'red' ? 'green' : 'red';
      nextTurnRef.current = target;

      setActiveThrow({ id: throwId, from, phase: 'windup' });

      const tFly = window.setTimeout(() => {
        setActiveThrow({ id: throwId, from, phase: 'flying' });
      }, 280);

      const tImpact = window.setTimeout(() => {
        setActiveThrow({ id: throwId, from, phase: 'impact' });
        spawnPoof({
          xPercent: target === 'red' ? 14 : 86,
          yPercent: 52,
          size: 'lg',
        });
      }, 860);

      const tReset = window.setTimeout(() => {
        setActiveThrow(null);
      }, 1450);

      timersRef.current.push(tFly, tImpact, tReset);

      if (scheduleFollowUp) {
        const tNext = window.setTimeout(() => {
          runThrow(target, true);
        }, 2050);
        timersRef.current.push(tNext);
      }
    },
    [clearTimers, isPageHidden, prefersReducedMotion, spawnPoof]
  );

  // Continuous snowball fight loop (paused under reduced-motion or hidden tab)
  useEffect(() => {
    if (prefersReducedMotion || isPageHidden) {
      clearTimers();
      return;
    }

    const startTimer = window.setTimeout(() => {
      triggerThrow(nextTurnRef.current, true);
    }, 900);
    timersRef.current.push(startTimer);

    return () => {
      clearTimers();
    };
  }, [clearTimers, isPageHidden, prefersReducedMotion, triggerThrow]);

  const effectiveThrow = prefersReducedMotion || isPageHidden ? null : activeThrow;

  const getPose = (character: GummyColor): GummyPose => {
    if (!effectiveThrow) return 'idle';
    if (effectiveThrow.from === character) {
      if (effectiveThrow.phase === 'windup') return 'windup';
      if (effectiveThrow.phase === 'flying') return 'throw';
      return 'idle';
    }
    if (effectiveThrow.phase === 'impact') return 'hit';
    return 'idle';
  };

  const handleEmptySpaceTap = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, dialog')) return;
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    spawnPoof({
      xPercent: 0,
      yPercent: 0,
      isPixelCoords: true,
      px: event.clientX - rect.left,
      py: event.clientY - rect.top,
      size: 'sm',
    });
  };

  return (
    <section
      ref={heroRef}
      onClick={handleEmptySpaceTap}
      aria-labelledby="hero-heading"
      className="relative z-20 flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip px-4 pt-16 pb-6 sm:px-6 sm:pt-20 sm:pb-10"
    >
      {/* Top Frosted Nav Bar */}
      <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
        <a
          href="#top"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-white/20 bg-slate-900/65 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-amber-200 shadow-lg backdrop-blur-md transition hover:border-amber-300/60 sm:min-h-[44px] sm:px-3.5 sm:py-2 sm:text-sm"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]"
          />
          <span className="font-display tracking-wide">{APP_CONFIG.name}</span>
        </a>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <a
            href="#advent-calendar"
            className="inline-flex min-h-[40px] items-center rounded-full border border-white/15 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-slate-100 backdrop-blur-md transition hover:border-amber-300/60 hover:text-amber-200 sm:min-h-[44px] sm:px-3.5 sm:py-2 sm:text-sm"
          >
            Advent Calendar
          </a>
          <a
            href="#features"
            className="inline-flex min-h-[40px] items-center rounded-full border border-white/15 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-slate-100 backdrop-blur-md transition hover:border-emerald-300/60 hover:text-emerald-200 sm:min-h-[44px] sm:px-3.5 sm:py-2 sm:text-sm"
          >
            Room Perks
          </a>
        </nav>
      </header>

      {/* Main Center Headline + CTAs */}
      <div className="relative z-20 mx-auto my-auto flex w-full max-w-2xl flex-col items-center pt-5 text-center sm:pt-2">
        <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-amber-200 uppercase backdrop-blur-sm">
          Holiday Party HQ
        </span>

        <h1
          id="hero-heading"
          className="font-display font-bold tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
          style={{
            fontSize: 'clamp(2.1rem, 1.3rem + 3.8vw, 4.1rem)',
            lineHeight: 1.08,
          }}
        >
          {APP_CONFIG.headline}
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200/95 sm:text-lg">
          {APP_CONFIG.tagline}
        </p>

        <div className="mt-7 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onOpenRoomModal('create')}
            className="font-display inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-300/50 bg-gradient-to-b from-rose-500 to-rose-700 px-6 py-3 text-base font-bold text-white shadow-[0_10px_28px_rgba(225,29,72,0.45)] transition hover:-translate-y-0.5 hover:from-rose-400 hover:to-rose-600 active:translate-y-0"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
              <path d="M12 2l2.4 5.2L20 8l-4 4 .9 5.6L12 15l-4.9 2.6L8 12 4 8l5.6-.8L12 2z" />
            </svg>
            Create a Room
          </button>

          <button
            type="button"
            onClick={() => onOpenRoomModal('join')}
            className="font-display inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-300/45 bg-emerald-800/75 px-6 py-3 text-base font-bold text-emerald-50 shadow-[0_10px_25px_rgba(6,78,59,0.4)] backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-emerald-700/85 active:translate-y-0"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7h3a5 5 0 010 10h-3m-6 0H6a5 5 0 010-10h3m-1 5h8" />
            </svg>
            Join with Code
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-300/80">
          Tip: Tap either gummy to toss a snowball, or tap the night sky for a snow poof!
        </p>
      </div>

      {/* Snowball Fight Stage (sits cleanly below text on mobile, flanks hero on md+) */}
      <div className="relative z-20 mx-auto mt-4 flex h-44 w-full max-w-6xl items-end justify-between px-1 sm:h-52 md:pointer-events-none md:mt-0 md:h-60 md:px-4">
        {/* Left Red Gummy */}
        <div className="pointer-events-auto relative flex flex-col items-center">
          <GummyCharacter
            variant="red"
            pose={getPose('red')}
            prefersReducedMotion={prefersReducedMotion}
            onThrowClick={() => triggerThrow('red', !prefersReducedMotion)}
            className="w-28 sm:w-36 md:w-44 lg:w-48"
          />
        </div>

        {/* Flying Snowball Arc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 bottom-16 h-32 sm:inset-x-24 md:inset-x-36 md:bottom-24"
        >
          <AnimatePresence>
            {effectiveThrow?.phase === 'flying' && !prefersReducedMotion && (
              <motion.div
                key={effectiveThrow.id}
                initial={{
                  left: effectiveThrow.from === 'red' ? '4%' : '96%',
                  top: '58%',
                  scale: 0.85,
                  opacity: 1,
                }}
                animate={{
                  left: effectiveThrow.from === 'red' ? '96%' : '4%',
                  top: ['58%', '-12%', '52%'],
                  scale: [0.85, 1.25, 0.95],
                  opacity: 1,
                }}
                exit={{ opacity: 0, scale: 1.5 }}
                transition={{
                  duration: 0.58,
                  ease: 'easeInOut',
                  top: { duration: 0.58, times: [0, 0.45, 1], ease: 'easeOut' },
                }}
                className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-200 bg-white shadow-[0_0_16px_rgba(255,255,255,0.95)]"
              >
                <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-sky-100" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Character Impact Poofs */}
          <AnimatePresence>
            {poofs
              .filter((p) => !p.isPixelCoords)
              .map((poof) => (
                <div
                  key={poof.id}
                  style={{ left: `${poof.xPercent}%`, top: `${poof.yPercent}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  {POOF_ANGLES.map((angle) => {
                    const rad = (angle * Math.PI) / 180;
                    const dist = poof.size === 'lg' ? 42 : 24;
                    return (
                      <motion.span
                        key={angle}
                        initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        animate={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                x: Math.cos(rad) * dist,
                                y: Math.sin(rad) * dist,
                                scale: 0.2,
                                opacity: 0,
                              }
                        }
                        transition={{ duration: 0.52, ease: 'easeOut' }}
                        className="absolute h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                      />
                    );
                  })}
                </div>
              ))}
          </AnimatePresence>
        </div>

        {/* Right Green Gummy */}
        <div className="pointer-events-auto relative flex flex-col items-center">
          <GummyCharacter
            variant="green"
            pose={getPose('green')}
            prefersReducedMotion={prefersReducedMotion}
            onThrowClick={() => triggerThrow('green', !prefersReducedMotion)}
            className="w-28 sm:w-36 md:w-44 lg:w-48"
          />
        </div>
      </div>

      {/* Hero-scoped Parallax Hills, Pine Trees & Foreground Snowbank */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[42svh] overflow-hidden select-none"
      >
        <motion.svg
          style={{ y: hillsParallaxY }}
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-8 h-[34svh] w-full sm:h-[38svh]"
        >
          <path
            d="M0,250 Q210,120 430,210 T880,170 T1260,210 L1440,165 L1440,420 L0,420 Z"
            fill="#132b59"
          />
          <path
            d="M0,295 Q280,190 560,265 T1080,220 T1440,260 L1440,420 L0,420 Z"
            fill="#1b3a6e"
          />
        </motion.svg>

        <motion.svg
          style={{ y: pinesParallaxY }}
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-4 h-[26svh] w-full sm:h-[30svh]"
        >
          <g fill="#0c3b2e">
            <polygon points="45,270 85,130 125,270" />
            <polygon points="95,270 140,100 185,270" />
            <polygon points="155,270 190,160 225,270" />
            <polygon points="235,270 265,180 295,270" />
          </g>
          <g fill="#0c3b2e">
            <polygon points="1130,270 1165,165 1200,270" />
            <polygon points="1195,270 1245,105 1295,270" />
            <polygon points="1275,270 1320,135 1365,270" />
            <polygon points="1350,270 1390,155 1430,270" />
          </g>
          <g fill="#dbeafe" opacity="0.72">
            <polygon points="140,100 123,152 140,145 157,152" />
            <polygon points="85,130 71,172 85,166 99,172" />
            <polygon points="1245,105 1228,158 1245,150 1262,158" />
            <polygon points="1320,135 1306,178 1320,171 1334,178" />
          </g>
        </motion.svg>

        {/* Cozy Foreground Snowbank fading smoothly into the deep midnight below */}
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[12svh] min-h-14 w-full"
        >
          <defs>
            <linearGradient id="snowbank-fade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="68%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#0b193c" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <path
            d="M0,75 Q240,15 520,68 T1060,55 T1440,72 L1440,160 L0,160 Z"
            fill="#cbd5e1"
          />
          <path
            d="M0,96 Q320,45 720,90 T1440,78 L1440,160 L0,160 Z"
            fill="url(#snowbank-fade)"
          />
        </svg>
      </div>

      {/* Tap-anywhere Snow Poofs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        <AnimatePresence>
          {poofs
            .filter((p) => p.isPixelCoords)
            .map((poof) => (
              <div
                key={poof.id}
                style={{ left: poof.px, top: poof.py }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                {POOF_ANGLES.slice(0, 7).map((angle, i) => {
                  const rad = (angle * Math.PI) / 180;
                  const dist = 18 + (i % 2) * 10;
                  return (
                    <motion.span
                      key={angle}
                      initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
                      animate={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : {
                              x: Math.cos(rad) * dist,
                              y: Math.sin(rad) * dist,
                              scale: 0.25,
                              opacity: 0,
                            }
                      }
                      transition={{ duration: 0.48, ease: 'easeOut' }}
                      className="absolute h-2 w-2 rounded-full bg-sky-100 shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                    />
                  );
                })}
              </div>
            ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
