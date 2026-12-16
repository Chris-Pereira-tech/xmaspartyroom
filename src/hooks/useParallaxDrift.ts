import { useEffect } from 'react';
import { useMotionValue, useSpring, type MotionValue } from 'framer-motion';

export interface ParallaxDriftValues {
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
}

/**
 * Provides smooth, spring-damped mouse-position motion values (-1..1) on fine-pointer desktops.
 * Disabled when `prefersReducedMotion` or `isPageHidden` is true.
 */
export function useParallaxDrift(
  prefersReducedMotion: boolean,
  isPageHidden: boolean
): ParallaxDriftValues {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const mouseX = useSpring(rawX, { stiffness: 70, damping: 22, mass: 0.8 });
  const mouseY = useSpring(rawY, { stiffness: 70, damping: 22, mass: 0.8 });

  useEffect(() => {
    if (prefersReducedMotion || isPageHidden) {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;

    if (!isFinePointer) {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      rawX.set(Math.max(-1, Math.min(1, nx)));
      rawY.set(Math.max(-1, Math.min(1, ny)));
    };

    const handleLeave = () => {
      rawX.set(0);
      rawY.set(0);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [isPageHidden, prefersReducedMotion, rawX, rawY]);

  return { mouseX, mouseY };
}
