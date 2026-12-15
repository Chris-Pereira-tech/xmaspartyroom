import { useEffect, useRef } from 'react';

interface SnowCanvasProps {
  prefersReducedMotion: boolean;
  isPageHidden: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  opacity: number;
}

/**
 * Lightweight 60fps falling snow canvas with gentle wind drift.
 * Automatically caps particles on small screens, pauses when tab is hidden,
 * and drops to minimal static flakes when `prefers-reduced-motion` is enabled.
 */
export function SnowCanvas({ prefersReducedMotion, isPageHidden }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 768;
    const flakeCount = prefersReducedMotion ? 12 : isMobile ? 34 : 68;

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.2 + Math.random() * (isMobile ? 2.4 : 3.0),
      speedY: 0.45 + Math.random() * 1.05,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.008 + Math.random() * 0.015,
      opacity: 0.35 + Math.random() * 0.55,
    }));

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 250, 252, ${flake.opacity})`;
        ctx.fill();
      }
    };

    // Reduced motion: render minimal static snow without continuous loop
    if (prefersReducedMotion) {
      drawFrame();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    // Pause animation loop while tab is hidden
    if (isPageHidden) {
      drawFrame();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      for (const flake of flakes) {
        flake.y += flake.speedY * dt;
        flake.driftPhase += flake.driftSpeed * dt;
        // Gentle wind sway + slight eastward breeze
        flake.x += (Math.sin(flake.driftPhase) * 0.45 + 0.14) * dt;

        if (flake.y > height + flake.radius) {
          flake.y = -flake.radius * 2;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        } else if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        }
      }

      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion, isPageHidden]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 select-none"
    />
  );
}
