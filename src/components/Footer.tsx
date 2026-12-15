import { APP_CONFIG } from '../config/appConfig';
import { useJingleSound } from '../hooks/useJingleSound';

/**
 * Cozy footer featuring a scalloped snowy ground edge,
 * an optional soft jingle-bells sound toggle (off by default, fails gracefully),
 * and a festive sign-off.
 */
export function Footer() {
  const { isPlaying, isUnavailable, toggleSound } = useJingleSound();

  return (
    <footer className="relative z-20 mt-8 bg-slate-100 text-slate-900">
      {/* Snowy Ground Edge Wave */}
      <div aria-hidden="true" className="pointer-events-none -mt-10 w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="block h-12 w-full sm:h-16"
        >
          <path
            d="M0,45 Q180,5 380,42 T820,38 T1220,44 T1440,30 L1440,90 L0,90 Z"
            fill="#f1f5f9"
          />
        </svg>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 pt-3 pb-8 text-center sm:flex-row sm:px-6 sm:text-left">
        <div>
          <p className="font-display text-lg font-bold text-slate-900">
            {APP_CONFIG.name}
          </p>
          <p className="text-sm font-medium text-slate-700">
            {APP_CONFIG.footerNote}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1.5 sm:items-end">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={isPlaying}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-rose-400 hover:bg-rose-50"
          >
            {isPlaying ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-rose-600">
                <path d="M11 5L6 9H2v6h4l5 4V5zm5.5 2.5a1 1 0 00-1.4 1.4 4.5 4.5 0 010 6.2 1 1 0 101.4 1.4 6.5 6.5 0 000-9z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-slate-600">
                <path d="M11 5L6 9H2v6h4l5 4V5zm9.7 3.3a1 1 0 00-1.4 0L17 10.6l-2.3-2.3a1 1 0 10-1.4 1.4L15.6 12l-2.3 2.3a1 1 0 101.4 1.4L17 13.4l2.3 2.3a1 1 0 001.4-1.4L18.4 12l2.3-2.3a1 1 0 000-1.4z" />
              </svg>
            )}
            <span>{isPlaying ? 'Jingle Bells: On' : 'Jingle Bells: Off'}</span>
          </button>

          {isUnavailable && (
            <p role="status" className="text-xs text-slate-600">
              Add a royalty-free track at <code className="font-mono">/public/audio/jingle-bells.mp3</code> to enable audio.
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
