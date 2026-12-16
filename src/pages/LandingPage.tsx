import { lazy, Suspense, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ParallaxBackground } from '../components/ParallaxBackground';
import { StringLights } from '../components/StringLights';
import { SnowCanvas } from '../components/SnowCanvas';
import { HeroSnowballFight } from '../components/HeroSnowballFight';
import { CornerControls } from '../components/CornerControls';
import { Footer } from '../components/Footer';
import { APP_CONFIG } from '../config/appConfig';
import { useReducedMotionAndVisibility } from '../hooks/useReducedMotionAndVisibility';

const AdventCalendar = lazy(() =>
  import('../components/AdventCalendar').then((m) => ({ default: m.AdventCalendar }))
);

const FeaturePreview = lazy(() =>
  import('../components/FeaturePreview').then((m) => ({ default: m.FeaturePreview }))
);

function SectionFallback() {
  return (
    <div className="mx-auto my-12 h-64 w-full max-w-6xl px-4 sm:px-6" aria-hidden="true">
      <div className="h-full w-full rounded-[2rem] border border-white/60 bg-white/40" />
    </div>
  );
}

/**
 * Existing Xmas Room landing page preserved intact visually, with "Create a Room"
 * and "Join with Code" routed to the real room flows.
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { prefersReducedMotion, isPageHidden } = useReducedMotionAndVisibility();

  useEffect(() => {
    document.title = `${APP_CONFIG.name} — ${APP_CONFIG.headline}`;
  }, []);

  return (
    <div
      id="top"
      data-page-hidden={isPageHidden ? 'true' : 'false'}
      className="relative min-h-[100svh] w-full overflow-x-clip text-[#24194d]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#ffc96b] focus:px-4 focus:py-2 focus:font-bold focus:text-[#24194d]"
      >
        Skip to content
      </a>

      <ParallaxBackground
        prefersReducedMotion={prefersReducedMotion}
        isPageHidden={isPageHidden}
      />
      <SnowCanvas
        prefersReducedMotion={prefersReducedMotion}
        isPageHidden={isPageHidden}
      />
      <StringLights />

      <main id="main-content" className="relative z-20">
        <HeroSnowballFight
          prefersReducedMotion={prefersReducedMotion}
          isPageHidden={isPageHidden}
          onOpenRoomModal={(mode) => navigate(mode === 'create' ? '/create' : '/join')}
        />

        <Suspense fallback={<SectionFallback />}>
          <AdventCalendar prefersReducedMotion={prefersReducedMotion} />
        </Suspense>

        <Suspense fallback={<SectionFallback />}>
          <FeaturePreview prefersReducedMotion={prefersReducedMotion} />
        </Suspense>
      </main>

      <Footer />
      <div className="hidden md:block">
        <CornerControls />
      </div>
    </div>
  );
}
