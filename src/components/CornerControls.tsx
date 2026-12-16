import { useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { useJingleSound } from '../hooks/useJingleSound';

/**
 * Bottom-right utility controls matching the campaign art direction:
 * rounded "English" pill next to circular sound-toggle and share buttons with crisp white rings.
 */
export function CornerControls() {
  const { isPlaying, isUnavailable, toggleSound } = useJingleSound();
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [langNote, setLangNote] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: APP_CONFIG.name,
          text: APP_CONFIG.headline,
          url: shareUrl,
        });
        setShareFeedback('Shared!');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback('Link copied!');
      }
    } catch {
      // User dismissed native share sheet or clipboard unavailable
    } finally {
      window.setTimeout(() => setShareFeedback(null), 2200);
    }
  };

  return (
    <div className="pointer-events-none relative z-40 flex flex-col items-end gap-2 md:fixed md:right-5 md:bottom-5">
      {(shareFeedback || isUnavailable || langNote) && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto rounded-full border border-white/80 bg-[#24194d]/90 px-3 py-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md"
        >
          {shareFeedback
            ? shareFeedback
            : isUnavailable
            ? 'Add /public/audio/jingle-bells.mp3 to play audio'
            : 'Language: English'}
        </div>
      )}

      <div className="pointer-events-auto flex items-center gap-2">
        {/* Rounded "English" pill */}
        <button
          type="button"
          onClick={() => {
            setLangNote(true);
            window.setTimeout(() => setLangNote(false), 1800);
          }}
          aria-label="Language: English"
          className="font-condensed inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border-2 border-white/90 bg-white/92 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase shadow-[0_6px_18px_rgba(36,25,77,0.25)] transition hover:bg-white"
        >
          <span>English</span>
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#5b4b9a] text-white"
          >
            <svg viewBox="0 0 20 20" className="h-3 w-3 fill-current">
              <path d="M5.5 7.5L10 12l4.5-4.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>

        {/* Circular Sound Toggle with White Ring */}
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? 'Mute Jingle Bells' : 'Play Jingle Bells'}
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-white shadow-[0_6px_18px_rgba(36,25,77,0.28)] transition hover:scale-105 ${
            isPlaying ? 'bg-[#d6403f] text-white' : 'bg-[#5b4b9a]/92 text-white hover:bg-[#5b4b9a]'
          }`}
        >
          {isPlaying ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
              <path d="M11 5L6 9H2v6h4l5 4V5zm5.5 2.5a1 1 0 00-1.4 1.4 4.5 4.5 0 010 6.2 1 1 0 101.4 1.4 6.5 6.5 0 000-9z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
              <path d="M12 2a2 2 0 00-2 2v.34A6.002 6.002 0 006 10v4.59l-1.7 1.7A1 1 0 005 18h14a1 1 0 00.7-1.71L18 14.59V10a6.002 6.002 0 00-4-5.66V4a2 2 0 00-2-2zm-2 18a2 2 0 104 0h-4z" />
            </svg>
          )}
        </button>

        {/* Circular Share Button with White Ring */}
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share Xmas Room"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#5b4b9a]/92 text-white shadow-[0_6px_18px_rgba(36,25,77,0.28)] transition hover:scale-105 hover:bg-[#5b4b9a]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.2">
            <circle cx="18" cy="5" r="2.5" />
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="18" cy="19" r="2.5" />
            <path strokeLinecap="round" d="M8.3 10.9l7.4-4.3M8.3 13.1l7.4 4.3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
