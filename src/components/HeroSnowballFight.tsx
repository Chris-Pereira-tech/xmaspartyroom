import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { APP_CONFIG } from '../config/appConfig';
import { useParallaxDrift } from '../hooks/useParallaxDrift';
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
 * Full-viewport Winter Dusk Hero with layered parallax scenery (misty mountains,
 * hillside chalet village with glowing windows & string lights, haze bands, frosted pines,
 * snowy foreground), mouse/scroll drift, handwritten hint arrows, and the Gummy Snowball Fight.
 */
export function HeroSnowballFight({
  prefersReducedMotion,
  isPageHidden,
  onOpenRoomModal,
}: HeroSnowballFightProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollY } = useScroll();
  const { mouseX, mouseY } = useParallaxDrift(prefersReducedMotion, isPageHidden);

  const mountainsScrollY = useTransform(scrollY, [0, 700], [0, prefersReducedMotion ? 0 : 95]);
  const villageScrollY = useTransform(scrollY, [0, 700], [0, prefersReducedMotion ? 0 : 60]);
  const pinesScrollY = useTransform(scrollY, [0, 700], [0, prefersReducedMotion ? 0 : 30]);

  const mountainsMouseX = useTransform(mouseX, [-1, 1], [14, -14]);
  const villageMouseX = useTransform(mouseX, [-1, 1], [24, -24]);
  const pinesMouseX = useTransform(mouseX, [-1, 1], [34, -34]);
  const foregroundMouseX = useTransform(mouseX, [-1, 1], [18, -18]);
  const subtleMouseY = useTransform(mouseY, [-1, 1], [6, -6]);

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

  const spawnPoof = useCallback((burst: Omit<PoofBurst, 'id'>) => {
    const id = seqIdRef.current++;
    setPoofs((prev) => [...prev.slice(-8), { ...burst, id }]);
    const t = window.setTimeout(() => {
      setPoofs((prev) => prev.filter((p) => p.id !== id));
    }, 650);
    timersRef.current.push(t);
  }, []);

  const triggerThrow = useCallback(
    function runThrow(from: GummyColor, scheduleFollowUp: boolean) {
      clearTimers();

      if (prefersReducedMotion || isPageHidden) {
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

  // Preserve exact snowball loop behavior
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
      className="relative z-20 flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip px-4 pt-14 pb-10 sm:px-6 sm:pt-16 sm:pb-20 md:pb-24"
    >
      {/* Top Dusk Header */}
      <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
        <a
          href="#top"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/75 bg-[#5b4b9a]/85 px-3.5 py-1.5 text-white shadow-[0_8px_24px_rgba(36,25,77,0.28)] backdrop-blur-md transition hover:bg-[#5b4b9a] sm:min-h-[46px] sm:px-4"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#ffc96b] shadow-[0_0_8px_#ffc96b]"
          />
          <span className="font-script text-lg tracking-wide whitespace-nowrap sm:text-xl">
            {APP_CONFIG.name}
          </span>
        </a>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <a
            href="#advent-calendar"
            className="font-condensed inline-flex min-h-[40px] items-center rounded-full border border-white/75 bg-[#5b4b9a]/80 px-3 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap text-white uppercase shadow-md backdrop-blur-md transition hover:bg-[#5b4b9a] sm:min-h-[44px] sm:px-4 sm:text-sm"
          >
            Advent
          </a>
          <a
            href="#features"
            className="font-condensed inline-flex min-h-[40px] items-center rounded-full border border-white/75 bg-[#5b4b9a]/80 px-3 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap text-white uppercase shadow-md backdrop-blur-md transition hover:bg-[#5b4b9a] sm:min-h-[44px] sm:px-4 sm:text-sm"
          >
            Inside a Room
          </a>
        </nav>
      </header>

      {/* Main Center Headline + Muted-Purple Pill CTAs */}
      <div className="relative z-30 mx-auto my-auto flex w-full max-w-2xl flex-col items-center pt-4 text-center sm:pt-2">
        <span className="font-condensed mb-2 inline-flex items-center gap-2 rounded-full border border-white/60 bg-[#5b4b9a]/75 px-3.5 py-1 text-xs font-semibold tracking-widest text-white uppercase shadow-sm backdrop-blur-sm">
          Winter Dusk Party HQ
        </span>

        <h1
          id="hero-heading"
          className="font-script text-white drop-shadow-[0_6px_22px_rgba(36,25,77,0.45)]"
          style={{
            fontSize: 'clamp(2.25rem, 1.35rem + 4.1vw, 4.35rem)',
            lineHeight: 1.15,
          }}
        >
          {APP_CONFIG.headline}
        </h1>

        <p className="mt-4 max-w-xl rounded-2xl bg-[#5b4b9a]/55 px-4 py-2 text-base font-semibold leading-relaxed text-white shadow-sm backdrop-blur-xs sm:text-lg">
          {APP_CONFIG.tagline}
        </p>

        <div className="mt-6 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onOpenRoomModal('create')}
            className="font-condensed inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-white/85 bg-[#5b4b9a] px-6 py-3 text-base font-bold tracking-wider text-white uppercase shadow-[0_12px_28px_rgba(36,25,77,0.34)] transition hover:-translate-y-0.5 hover:bg-[#4e3f89] active:translate-y-0"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-[#ffc96b]">
              <path d="M12 2l2.4 5.2L20 8l-4 4 .9 5.6L12 15l-4.9 2.6L8 12 4 8l5.6-.8L12 2z" />
            </svg>
            Create a Room
          </button>

          <button
            type="button"
            onClick={() => onOpenRoomModal('join')}
            className="font-condensed inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-white/90 bg-[#8b7fc7]/90 px-6 py-3 text-base font-bold tracking-wider text-white uppercase shadow-[0_12px_26px_rgba(36,25,77,0.28)] backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-[#5b4b9a] active:translate-y-0"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7h3a5 5 0 010 10h-3m-6 0H6a5 5 0 010-10h3m-1 5h8" />
            </svg>
            Join with Code
          </button>
        </div>

        {/* Circular Scroll-down Cue with White Ring */}
        <a
          href="#advent-calendar"
          aria-label="Scroll to Christmas tracker and Advent Calendar"
          className="mt-5 inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#5b4b9a]/85 text-white shadow-lg transition hover:scale-105 hover:bg-[#5b4b9a]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </a>
      </div>

      {/* Snowball Fight Stage + Handwritten "Tap them!" Hint Arrow */}
      <div className="relative z-20 mx-auto mt-3 flex h-44 w-full max-w-5xl items-end justify-between px-1 sm:h-48 md:pointer-events-none md:mt-0 md:h-48 md:px-6">
        {/* Left Red Gummy + Handwritten Hint */}
        <div className="pointer-events-auto relative flex flex-col items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none -top-11 left-4 mb-1 flex items-end gap-1 sm:-top-12 sm:left-8 md:absolute"
          >
            <span className="font-script -rotate-6 text-sm text-[#24194d] drop-shadow-[0_1px_4px_rgba(255,255,255,0.9)] sm:text-base">
              Tap them!
            </span>
            <svg viewBox="0 0 36 28" className="h-6 w-8 text-[#5b4b9a]">
              <path
                d="M4,6 Q20,4 28,22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M22,19 L29,23 L31,15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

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
                className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#8b7fc7]/60 bg-white shadow-[0_0_18px_rgba(255,255,255,0.95)]"
              >
                <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-[#f3c9d8]" />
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
                        className="absolute h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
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

      {/* Layered Parallax Winter Dusk Scenery (back -> front):
          Misty Mountains -> Haze -> Hillside Chalets w/ glowing windows & lights -> Haze -> Frosted Pines -> Snowy Foreground */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[52svh] overflow-hidden select-none"
      >
        {/* Layer 1: Pale Misty Alpine Mountains */}
        <motion.svg
          style={{
            x: prefersReducedMotion ? 0 : mountainsMouseX,
            y: prefersReducedMotion ? 0 : mountainsScrollY,
          }}
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute -inset-x-8 bottom-12 h-[42svh] w-[calc(100%+4rem)]"
        >
          {/* Far misty peaks */}
          <path
            d="M0,300 L140,145 L275,245 L420,98 L585,235 L745,140 L920,250 L1110,112 L1295,225 L1440,135 L1440,420 L0,420 Z"
            fill="#9b8fc9"
            opacity="0.72"
          />
          {/* Sunlit snow facets */}
          <path
            d="M420,98 L495,210 L425,205 L380,230 Z M1110,112 L1195,212 L1120,206 L1065,232 Z M140,145 L205,230 L135,222 Z"
            fill="#f7e8f3"
            opacity="0.58"
          />
          {/* Mid alpine ridge */}
          <path
            d="M0,330 Q180,210 380,280 T820,235 T1220,275 L1440,225 L1440,420 L0,420 Z"
            fill="#b6a7dc"
            opacity="0.88"
          />
        </motion.svg>

        {/* Haze Band 1 */}
        <div
          className="absolute inset-x-0 bottom-20 h-28"
          style={{
            background:
              'linear-gradient(180deg, rgba(243,201,216,0) 0%, rgba(251,217,192,0.5) 55%, rgba(243,201,216,0) 100%)',
          }}
        />

        {/* Layer 2: Hillside Village of Cozy Chalets with Glowing Windows (#FFC96B) & String Lights */}
        <motion.svg
          style={{
            x: prefersReducedMotion ? 0 : villageMouseX,
            y: prefersReducedMotion ? 0 : villageScrollY,
          }}
          viewBox="0 0 1440 340"
          preserveAspectRatio="none"
          className="absolute -inset-x-8 bottom-8 h-[32svh] w-[calc(100%+4rem)]"
        >
          <motion.g style={{ y: prefersReducedMotion ? 0 : subtleMouseY }}>
            {/* Rolling snowy hillside */}
            <path
              d="M0,255 Q260,175 540,228 T1060,192 T1440,220 L1440,340 L0,340 Z"
              fill="#d9cfea"
            />

            {/* Chalet 1 (Left hillside) */}
            <g transform="translate(210, 178)">
              <rect x="6" y="22" width="52" height="32" rx="2" fill="#6f588c" />
              <polygon points="0,24 32,2 64,24" fill="#4f3e70" />
              <polygon points="-2,24 32,0 66,24 58,24 32,7 6,24" fill="#ffffff" />
              {/* Warm Glowing Windows */}
              <rect x="14" y="30" width="11" height="12" rx="1.5" fill="#ffc96b" />
              <rect x="37" y="30" width="11" height="12" rx="1.5" fill="#ffc96b" />
              <rect x="26" y="40" width="8" height="14" rx="1" fill="#ffc96b" opacity="0.85" />
            </g>

            {/* Chalet 2 (Center-left ridge) */}
            <g transform="translate(465, 166)">
              <rect x="4" y="20" width="44" height="28" rx="2" fill="#775f96" />
              <polygon points="-2,22 26,3 54,22" fill="#524075" />
              <polygon points="-4,22 26,1 56,22 49,22 26,7 3,22" fill="#ffffff" />
              <rect x="11" y="27" width="9" height="10" rx="1.5" fill="#ffc96b" />
              <rect x="30" y="27" width="9" height="10" rx="1.5" fill="#ffc96b" />
            </g>

            {/* Chalet 3 (Right grand alpine lodge) */}
            <g transform="translate(970, 148)">
              <rect x="8" y="26" width="76" height="42" rx="2" fill="#68528a" />
              <polygon points="0,28 46,2 92,28" fill="#4b3a6c" />
              <polygon points="-3,28 46,0 95,28 86,28 46,7 6,28" fill="#ffffff" />
              {/* Balcony string lights */}
              <path d="M12,44 Q46,50 80,44" fill="none" stroke="#3b2d73" strokeWidth="1.2" />
              <circle cx="20" cy="46" r="2" fill="#ffc96b" />
              <circle cx="34" cy="47.5" r="2" fill="#f3c9d8" />
              <circle cx="46" cy="48" r="2" fill="#ffc96b" />
              <circle cx="58" cy="47.5" r="2" fill="#d6403f" />
              <circle cx="72" cy="46" r="2" fill="#ffc96b" />
              {/* Glowing windows */}
              <rect x="16" y="31" width="12" height="11" rx="1.5" fill="#ffc96b" />
              <rect x="40" y="31" width="12" height="11" rx="1.5" fill="#ffc96b" />
              <rect x="64" y="31" width="12" height="11" rx="1.5" fill="#ffc96b" />
              <rect x="22" y="51" width="14" height="12" rx="1.5" fill="#ffc96b" />
              <rect x="56" y="51" width="14" height="12" rx="1.5" fill="#ffc96b" />
            </g>

            {/* Chalet 4 (Far right) */}
            <g transform="translate(1190, 174)">
              <rect x="5" y="18" width="46" height="28" rx="2" fill="#775f96" />
              <polygon points="-1,20 28,2 57,20" fill="#524075" />
              <polygon points="-3,20 28,0 59,20 52,20 28,6 4,20" fill="#ffffff" />
              <rect x="13" y="25" width="9" height="10" rx="1.5" fill="#ffc96b" />
              <rect x="33" y="25" width="9" height="10" rx="1.5" fill="#ffc96b" />
            </g>
          </motion.g>
        </motion.svg>

        {/* Haze Band 2 */}
        <div
          className="absolute inset-x-0 bottom-10 h-24"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(243,201,216,0.45) 50%, rgba(255,255,255,0) 100%)',
          }}
        />

        {/* Layer 3: Frosted Snow-Dusted Pines */}
        <motion.svg
          style={{
            x: prefersReducedMotion ? 0 : pinesMouseX,
            y: prefersReducedMotion ? 0 : pinesScrollY,
          }}
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute -inset-x-10 bottom-4 h-[26svh] w-[calc(100%+5rem)] sm:h-[30svh]"
        >
          {/* Left frosted pine cluster */}
          <g fill="#2f6b4f" opacity="0.82">
            <polygon points="45,275 88,132 131,275" />
            <polygon points="105,275 152,102 199,275" />
            <polygon points="175,275 212,165 249,275" />
          </g>
          <g fill="#f5f0fb">
            <polygon points="88,132 68,185 88,176 108,185" />
            <polygon points="152,102 129,165 152,155 175,165" />
            <polygon points="212,165 196,205 212,198 228,205" />
          </g>

          {/* Right frosted pine cluster */}
          <g fill="#2f6b4f" opacity="0.82">
            <polygon points="1185,275 1222,165 1259,275" />
            <polygon points="1245,275 1294,104 1343,275" />
            <polygon points="1325,275 1370,136 1415,275" />
          </g>
          <g fill="#f5f0fb">
            <polygon points="1222,165 1206,205 1222,198 1238,205" />
            <polygon points="1294,104 1271,168 1294,158 1317,168" />
            <polygon points="1370,136 1350,188 1370,179 1390,188" />
          </g>
        </motion.svg>

        {/* Layer 4: Snowy Foreground Bank fading smoothly into the dusk gradient */}
        <motion.svg
          style={{ x: prefersReducedMotion ? 0 : foregroundMouseX }}
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute -inset-x-6 bottom-0 h-[13svh] min-h-16 w-[calc(100%+3rem)]"
        >
          <defs>
            <linearGradient id="dusk-snowbank-fade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#f6eefb" />
              <stop offset="100%" stopColor="#8b7fc7" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,74 Q240,18 520,68 T1060,54 T1440,70 L1440,160 L0,160 Z"
            fill="#ebe3f7"
            opacity="0.92"
          />
          <path
            d="M0,94 Q320,42 720,88 T1440,76 L1440,160 L0,160 Z"
            fill="url(#dusk-snowbank-fade)"
          />
        </motion.svg>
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
                      className="absolute h-2 w-2 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]"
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
