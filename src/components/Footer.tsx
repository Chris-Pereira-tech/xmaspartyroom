import { APP_CONFIG } from '../config/appConfig';
import { CornerControls } from './CornerControls';

/**
 * Cozy snowy-edge footer in the winter dusk palette, hosting the CornerControls
 * inline on mobile (<768px) and leaving bottom-right room on md+ where CornerControls is fixed.
 */
export function Footer() {
  return (
    <footer className="relative z-20 mt-8 bg-white text-[#24194d]">
      {/* Snowy Ground Edge Wave */}
      <div aria-hidden="true" className="pointer-events-none -mt-10 w-full overflow-hidden leading-none">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="block h-12 w-full sm:h-16">
          <path
            d="M0,45 Q180,5 380,42 T820,38 T1220,44 T1440,30 L1440,90 L0,90 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 pt-3 pb-10 text-center sm:px-6 md:flex-row md:pb-12 md:text-left">
        <div>
          <p className="font-script text-xl text-[#5b4b9a]">{APP_CONFIG.name}</p>
          <p className="text-sm font-semibold text-[#3b2d73]">{APP_CONFIG.footerNote}</p>
        </div>

        <p className="font-condensed text-xs font-semibold tracking-wider text-[#5b4b9a] uppercase md:pr-56">
          Secret Santa · Games · Party Details · Photos
        </p>

        <div className="md:hidden">
          <CornerControls />
        </div>
      </div>
    </footer>
  );
}
