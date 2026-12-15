import { useEffect, useState } from 'react';

export interface MotionAndVisibilityState {
  prefersReducedMotion: boolean;
  isPageHidden: boolean;
  shouldAnimate: boolean;
}

/**
 * Tracks `prefers-reduced-motion` and `document.visibilityState`
 * so animations and canvas loops pause when the tab is hidden or reduced motion is requested.
 */
export function useReducedMotionAndVisibility(): MotionAndVisibilityState {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [isPageHidden, setIsPageHidden] = useState(() => {
    if (typeof document === 'undefined') return false;
    return document.visibilityState === 'hidden';
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsPageHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  return {
    prefersReducedMotion,
    isPageHidden,
    shouldAnimate: !prefersReducedMotion && !isPageHidden,
  };
}
