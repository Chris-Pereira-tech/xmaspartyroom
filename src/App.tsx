import { lazy, Suspense, useEffect, useState } from 'react';
import { ParallaxBackground } from './components/ParallaxBackground';
import { StringLights } from './components/StringLights';
import { SnowCanvas } from './components/SnowCanvas';
import { HeroSnowballFight } from './components/HeroSnowballFight';
import { RoomModal, type RoomModalMode } from './components/RoomModal';
import { Footer } from './components/Footer';
import { APP_CONFIG } from './config/appConfig';
import { useReducedMotionAndVisibility } from './hooks/useReducedMotionAndVisibility';

const AdventCalendar = lazy(() =>
  import('./components/AdventCalendar').then((m) => ({ default: m.AdventCalendar }))
);

const FeaturePreview = lazy(() =>
  import('./components/FeaturePreview').then((m) => ({ default: m.FeaturePreview }))
);

function SectionFallback() {
  return (
    <div className="mx-auto my-12 h-64 w-full max-w-6xl px-4 sm:px-6" aria-hidden="true">
      <div className="h-full w-full rounded-[2rem] border border-white/10 bg-slate-900/40" />
    </div>
  );
}

export function App() {
  const { prefersReducedMotion, isPageHidden } = useReducedMotionAndVisibility();
  const [roomModalMode, setRoomModalMode] = useState<RoomModalMode>(null);

  useEffect(() => {
    document.title = `${APP_CONFIG.name} — ${APP_CONFIG.headline}`;
  }, []);

  return (
    <div
      id="top"
      data-page-hidden={isPageHidden ? 'true' : 'false'}
      className="relative min-h-[100svh] w-full overflow-x-clip text-slate-100"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-amber-400 focus:px-4 focus:py-2 focus:font-bold focus:text-slate-950"
      >
        Skip to content
      </a>

      <ParallaxBackground prefersReducedMotion={prefersReducedMotion} />
      <SnowCanvas
        prefersReducedMotion={prefersReducedMotion}
        isPageHidden={isPageHidden}
      />
      <StringLights />

      <main id="main-content" className="relative z-20">
        <HeroSnowballFight
          prefersReducedMotion={prefersReducedMotion}
          isPageHidden={isPageHidden}
          onOpenRoomModal={(mode) => setRoomModalMode(mode)}
        />

        <Suspense fallback={<SectionFallback />}>
          <AdventCalendar prefersReducedMotion={prefersReducedMotion} />
        </Suspense>

        <Suspense fallback={<SectionFallback />}>
          <FeaturePreview prefersReducedMotion={prefersReducedMotion} />
        </Suspense>
      </main>

      <Footer />

      <RoomModal
        mode={roomModalMode}
        onClose={() => setRoomModalMode(null)}
        onSwitchMode={(next) => setRoomModalMode(next)}
      />
    </div>
  );
}

export default App;
