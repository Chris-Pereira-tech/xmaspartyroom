import { motion, useScroll, useTransform } from 'framer-motion';

interface ParallaxBackgroundProps {
  prefersReducedMotion: boolean;
}

const STARS = [
  { x: 6, y: 8, size: 2.5, dur: '3.6s', delay: '0s' },
  { x: 14, y: 18, size: 2, dur: '4.4s', delay: '0.7s' },
  { x: 22, y: 10, size: 3, dur: '3.9s', delay: '1.3s' },
  { x: 31, y: 24, size: 2, dur: '5.1s', delay: '0.4s' },
  { x: 39, y: 12, size: 2.8, dur: '4.2s', delay: '1.9s' },
  { x: 48, y: 7, size: 2, dur: '3.7s', delay: '0.9s' },
  { x: 56, y: 19, size: 3.2, dur: '4.8s', delay: '1.1s' },
  { x: 64, y: 11, size: 2.2, dur: '3.5s', delay: '2.2s' },
  { x: 73, y: 22, size: 2.6, dur: '4.6s', delay: '0.3s' },
  { x: 82, y: 9, size: 3, dur: '3.8s', delay: '1.6s' },
  { x: 90, y: 16, size: 2.2, dur: '4.9s', delay: '0.5s' },
  { x: 95, y: 26, size: 2.5, dur: '4.1s', delay: '1.4s' },
  { x: 10, y: 34, size: 1.8, dur: '5.0s', delay: '0.8s' },
  { x: 27, y: 38, size: 2.2, dur: '4.3s', delay: '1.8s' },
  { x: 70, y: 35, size: 2, dur: '3.9s', delay: '1.2s' },
  { x: 86, y: 39, size: 2.6, dur: '4.5s', delay: '0.2s' },
  { x: 18, y: 62, size: 2, dur: '4.7s', delay: '0.6s' },
  { x: 52, y: 74, size: 2.4, dur: '4.0s', delay: '1.5s' },
  { x: 84, y: 68, size: 2, dur: '5.2s', delay: '0.9s' },
];

/**
 * Fixed deep winter night sky with glowing moon and slow-shimmering stars.
 * Keeps contrast high across all scrolled sections below the hero.
 */
export function ParallaxBackground({ prefersReducedMotion }: ParallaxBackgroundProps) {
  const { scrollY } = useScroll();
  const starsY = useTransform(scrollY, [0, 1200], [0, prefersReducedMotion ? 0 : -40]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Deep midnight sky + soft winter moon glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 80% 18%, rgba(254, 240, 138, 0.14) 0%, rgba(56, 189, 248, 0.08) 28%, transparent 55%), linear-gradient(180deg, #050b1d 0%, #0b193c 48%, #10254f 100%)',
        }}
      />

      {/* Glowing Moon */}
      <motion.div
        style={{ y: starsY }}
        className="absolute top-18 right-[10%] h-14 w-14 rounded-full bg-amber-100/90 shadow-[0_0_55px_18px_rgba(254,243,199,0.28)] sm:top-20 sm:right-[14%] sm:h-20 sm:w-20"
      >
        <div className="absolute top-3 left-3 h-3.5 w-3.5 rounded-full bg-amber-200/50" />
        <div className="absolute right-4 bottom-4 h-5 w-5 rounded-full bg-amber-200/40" />
      </motion.div>

      {/* Twinkling Stars */}
      <motion.div style={{ y: starsY }} className="absolute inset-0">
        {STARS.map((star, idx) => (
          <span
            key={idx}
            className="animate-star absolute rounded-full bg-amber-50 shadow-[0_0_8px_rgba(255,255,255,0.85)]"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                '--star-dur': star.dur,
                '--star-delay': star.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </motion.div>
    </div>
  );
}
