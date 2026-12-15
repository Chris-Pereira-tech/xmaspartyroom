import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';

export interface JingleSoundState {
  isPlaying: boolean;
  isUnavailable: boolean;
  toggleSound: () => void;
}

/**
 * Manages optional background jingle-bell audio (off by default).
 * Attempts to play `APP_CONFIG.soundFileUrl` and fails gracefully if the placeholder file is missing.
 */
export function useJingleSound(): JingleSoundState {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const toggleSound = useCallback(() => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    try {
      if (!audioRef.current) {
        const audio = new Audio(APP_CONFIG.soundFileUrl);
        audio.loop = true;
        audio.volume = 0.25;
        audio.addEventListener('error', () => {
          setIsPlaying(false);
          setIsUnavailable(true);
        });
        audioRef.current = audio;
      }

      const playPromise = audioRef.current.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsUnavailable(false);
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
            setIsUnavailable(true);
          });
      } else {
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
      setIsUnavailable(true);
    }
  }, [isPlaying]);

  return { isPlaying, isUnavailable, toggleSound };
}
