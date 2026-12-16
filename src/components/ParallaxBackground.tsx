import { motion, useScroll, useTransform } from 'framer-motion';
import { useParallaxDrift } from '../hooks/useParallaxDrift';

interface ParallaxBackgroundProps {
  prefersReducedMotion: boolean;
  isPageHidden: boolean;
}

const STARS = [
  { x: 6, y: 7, size: 2.5, dur: '3.6s', delay: '0s' },
  { x: 14, y: 15, size: 2, dur: '4.4s', delay: '0.7s' },
  { x: 22, y: 9, size: 3, dur: '3.9s', delay: '1.3s' },
  { x: 31, y: 20, size: 2, dur: '5.1s', delay: '0.4s' },
  { x: 39, y: 11, size: 2.8, dur: '4.2s', delay: '1.9s' },
  { x: 48, y: 6, size: 2, dur: '3.7s', delay: '0.9s' },
  { x: 56, y: 16, size: 3.2, dur: '4.8s', delay: '1.1s' },
  { x: 64, y: 10, size: 2.2, dur: '3.5s', delay: '2.2s' },
  { x: 73, y: 18, size: 2.6, dur: '4.6s', delay: '0.3s' },
  { x: 82, y: 8, size: 3, dur: '3.8s', delay: '1.6s' },
  { x: 90, y: 14, size: 2.2, dur: '4.9s', delay: '0.5s' },
  { x: 95, y: 22, size: 2.5, dur: '4.1s', delay: '1.4s' },
  { x: 10, y: 28, size: 1.8, dur: '5.0s', delay: '0.8s' },
  { x: 27, y: 31, size: 2.2, dur: '4.3s', delay: '1.8s' },
  { x: 70, y: 29, size: 2, dur: '3.9s', delay: '1.2s' },
  { x: 86, y: 33, size: 2.6, dur: '4.5s', delay: '0.2s' },
];

/**
 * Dreamy winter dusk sky: deep violet (#5B4B9A) and lavender (#8B7FC7) fading
 * into dusk pink (#F3C9D8) and peach (#FBD9C0) at the horizon, with a soft
 * glowing sun/moon and stars driven by mouse (desktop) and scroll (mobile).
 */
export function ParallaxBackground({
  prefersReducedMotion,
  isPageHidden,
}: ParallaxBackgroundProps) {
  const { scrollY } = useScroll();
  const { mouseX, mouseY } = useParallaxDrift(prefersReducedMotion, isPageHidden);

  const starsScrollY = useTransform(scrollY, [0, 1200], [0, prefersReducedMotion ? 0 : -38]);
  const sunScrollY = useTransform(scrollY, [0, 1200], [0, prefersReducedMotion ? 0 : -22]);
  const skyDriftX = useTransform(mouseX, [-1, 1], [10, -10]);
  const skyDriftY = useTransform(mouseY, [-1, 1], [8, -8]);
  const sunDriftX = useTransform(mouseX, [-1, 1], [18, -18]);
  const sunDriftY = useTransform(mouseY, [-1, 1], [12, -12]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Lavender-purple to dusk-pink & peach winter dusk gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 58% 36%, rgba(251, 217, 192, 0.55) 0%, rgba(243, 201, 216, 0.25) 36%, transparent 65%), linear-gradient(180deg, #4b3b88 0%, #5b4b9a 24%, #8b7fc7 54%, #e5b7ce 80%, #fbd9c0 100%)',
        }}
      />

      {/* Large Soft Glowing Dusk Sun / Moon */}
      <motion.div
        style={{
          x: prefersReducedMotion ? 0 : sunDriftX,
          y: prefersReducedMotion ? 0 : sunScrollY,
        }}
        className="absolute top-[22%] left-[54%] -translate-x-1/2 sm:top-[20%] sm:left-[58%]"
      >
        <motion.div
          style={{ y: prefersReducedMotion ? 0 : sunDriftY }}
          className="relative h-28 w-28 rounded-full sm:h-40 sm:w-40"
        >
          <div
            className="absolute -inset-10 rounded-full opacity-80"
            style={{
              background:
                'radial-gradient(circle, rgba(255,244,224,0.85) 0%, rgba(251,217,192,0.45) 45%, rgba(243,201,216,0) 75%)',
            }}
          />
          <div
            className="h-full w-full rounded-full"
            style={{
              background:
                'radial-gradient(circle at 45% 42%, #ffffff 0%, #fff4db 58%, #fbd9c0 100%)',
              boxShadow: '0 0 60px 20px rgba(255, 201, 107, 0.35)',
            }}
          />
        </motion.div>
      </motion.div>

      {/* Soft Twinkling Stars in Upper Twilight */}
      <motion.div
        style={{
          x: prefersReducedMotion ? 0 : skyDriftX,
          y: prefersReducedMotion ? 0 : starsScrollY,
        }}
        className="absolute inset-0"
      >
        <motion.div style={{ y: prefersReducedMotion ? 0 : skyDriftY }} className="relative h-full w-full">
          {STARS.map((star, idx) => (
            <span
              key={idx}
              className="animate-star absolute rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]"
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
      </motion.div>
    </div>
  );
}
