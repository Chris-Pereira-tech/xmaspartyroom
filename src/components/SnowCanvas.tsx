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
  isBokeh: boolean;
}

/**
 * 60fps canvas snowfall mixing crisp small flakes with soft bokeh-style snow orbs.
 * Caps particles on small screens, pauses when hidden, and falls back to static flakes
 * when `prefers-reduced-motion` is enabled.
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
    const flakeCount = prefersReducedMotion ? 12 : isMobile ? 32 : 64;

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const isBokeh = idx % 4 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: isBokeh
          ? 4.5 + Math.random() * (isMobile ? 4.5 : 7.5)
          : 1.2 + Math.random() * (isMobile ? 2.1 : 2.6),
        speedY: isBokeh ? 0.32 + Math.random() * 0.55 : 0.45 + Math.random() * 0.95,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.015,
        opacity: isBokeh ? 0.2 + Math.random() * 0.25 : 0.42 + Math.random() * 0.48,
        isBokeh,
      };
    });

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (flake.isBokeh) {
          // Soft radial-gradient bokeh orb (GPU-friendly alternative to canvas blur filters)
          const grad = ctx.createRadialGradient(
            flake.x,
            flake.y,
            flake.radius * 0.12,
            flake.x,
            flake.y,
            flake.radius
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${flake.opacity})`);
          grad.addColorStop(0.6, `rgba(251, 217, 192, ${flake.opacity * 0.45})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
          ctx.fill();
        }
      }
    };

    if (prefersReducedMotion) {
      drawFrame();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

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
        flake.x += (Math.sin(flake.driftPhase) * 0.42 + 0.12) * dt;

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
