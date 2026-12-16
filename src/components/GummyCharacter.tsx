import { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';

export type GummyColor = 'red' | 'green';
export type GummyPose = 'idle' | 'windup' | 'throw' | 'hit';

interface GummyCharacterProps {
  variant: GummyColor;
  pose: GummyPose;
  prefersReducedMotion: boolean;
  onThrowClick: () => void;
  className?: string;
}

/**
 * Glossy, jelly-candy SVG character with blinking eyes, festive hat/scarf,
 * and squishy spring animations for wind-up, throw, and snowball hit.
 */
export function GummyCharacter({
  variant,
  pose,
  prefersReducedMotion,
  onThrowClick,
  className = '',
}: GummyCharacterProps) {
  const uid = useId().replace(/:/g, '');
  const [isBlinking, setIsBlinking] = useState(false);
  const isRed = variant === 'red';
  const facing = isRed ? 1 : -1;

  // Periodic natural eye blink
  useEffect(() => {
    if (prefersReducedMotion) return;
    let timeoutId: number;
    const scheduleBlink = () => {
      const wait = 2400 + Math.random() * 2600;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, wait);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, [prefersReducedMotion]);

  const bodyAnimate = (() => {
    if (prefersReducedMotion) {
      return { scaleX: 1, scaleY: 1, y: 0, rotate: 0 };
    }
    switch (pose) {
      case 'windup':
        return {
          scaleX: 1.07,
          scaleY: 0.91,
          y: 4,
          rotate: -10 * facing,
          transition: { duration: 0.28, ease: 'easeOut' as const },
        };
      case 'throw':
        return {
          scaleX: 0.94,
          scaleY: 1.07,
          y: -5,
          rotate: 11 * facing,
          transition: { type: 'spring' as const, stiffness: 420, damping: 16 },
        };
      case 'hit':
        return {
          scaleX: [1, 1.26, 0.88, 1.08, 0.97, 1],
          scaleY: [1, 0.72, 1.14, 0.93, 1.03, 1],
          rotate: [0, -11 * facing, 8 * facing, -4 * facing, 2 * facing, 0],
          y: [0, 10, -4, 2, 0],
          transition: { duration: 0.56, ease: 'easeOut' as const },
        };
      case 'idle':
      default:
        return {
          scaleX: [1, 1.025, 1],
          scaleY: [1, 0.975, 1],
          y: [0, -5, 0],
          rotate: 0,
          transition: {
            duration: 2.2,
            repeat: Infinity,
            ease: 'easeInOut' as const,
            delay: isRed ? 0 : 0.6,
          },
        };
    }
  })();

  const armRotate = (() => {
    if (prefersReducedMotion) return 0;
    if (pose === 'windup') return -42 * facing;
    if (pose === 'throw') return 48 * facing;
    if (pose === 'hit') return -24 * facing;
    return 0;
  })();

  const bodyGradId = `gummy-body-${uid}`;
  const shineGradId = `gummy-shine-${uid}`;
  const shadowGradId = `gummy-shadow-${uid}`;

  const label = isRed
    ? 'Red gummy character wearing a Santa hat — tap to throw a snowball'
    : 'Green gummy character wearing an elf hat — tap to throw a snowball';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onThrowClick();
      }}
      aria-label={label}
      className={`group relative cursor-pointer select-none rounded-3xl p-1 transition-transform active:scale-95 focus-visible:outline-amber-300 ${className}`}
    >
      {/* Soft violet-tinted snow shadow so gummies stand out against pastel snow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-1 left-4 h-3.5 rounded-full bg-[#3a2a6b]/35 blur-sm"
      />

      <motion.div
        animate={bodyAnimate}
        style={{ transformOrigin: '50% 92%' }}
        className="relative"
      >
        <svg
          viewBox="0 0 180 205"
          className="h-auto w-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={bodyGradId} cx="36%" cy="30%" r="68%">
              {isRed ? (
                <>
                  <stop offset="0%" stopColor="#ff7b7a" stopOpacity="0.98" />
                  <stop offset="52%" stopColor="#d6403f" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#8e2124" stopOpacity="0.99" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#65b88f" stopOpacity="0.98" />
                  <stop offset="52%" stopColor="#2f6b4f" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#1b4331" stopOpacity="0.99" />
                </>
              )}
            </radialGradient>

            <linearGradient id={shineGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back stubby arm */}
          <ellipse
            cx={isRed ? 38 : 142}
            cy={126}
            rx="15"
            ry="11"
            transform={`rotate(${isRed ? -22 : 22} ${isRed ? 38 : 142} 126)`}
            fill={isRed ? '#d6403f' : '#2f6b4f'}
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="2.2"
          />

          {/* Main squishy jelly-blob body */}
          <path
            d="M42,88 C42,46 138,46 138,88 C148,118 148,158 134,174 C122,188 58,188 46,174 C32,158 32,118 42,88 Z"
            fill={`url(#${bodyGradId})`}
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="3.2"
          />

          {/* Cute rounded gummy ears */}
          <circle
            cx="52"
            cy="64"
            r="14"
            fill={isRed ? '#e55c5b' : '#3d8563'}
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="2.2"
          />
          <circle
            cx="128"
            cy="64"
            r="14"
            fill={isRed ? '#e55c5b' : '#3d8563'}
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="2.2"
          />

          {/* Re-draw body top contour slightly so ears tuck softly behind */}
          <path
            d="M44,86 C48,50 132,50 136,86"
            fill={isRed ? '#d6403f' : '#2f6b4f'}
            opacity="0.7"
          />

          {/* Inner jelly belly glow */}
          <ellipse cx="90" cy="142" rx="34" ry="26" fill={`url(#${shadowGradId})`} />

          {/* Glossy specular candy highlights */}
          <ellipse
            cx="66"
            cy="78"
            rx="18"
            ry="10"
            transform="rotate(-24 66 78)"
            fill={`url(#${shineGradId})`}
          />
          <circle cx="52" cy="96" r="4.5" fill="#ffffff" opacity="0.58" />

          {/* Festive Scarf for Green Gummy */}
          {!isRed && (
            <g>
              <path
                d="M46,120 Q90,134 134,120 Q138,131 130,136 Q90,148 50,136 Q42,131 46,120 Z"
                fill="#dc2626"
                stroke="#fef2f2"
                strokeWidth="1.8"
              />
              {/* Scarf stripes */}
              <path d="M68,125 L66,138" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
              <path d="M92,128 L92,141" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
              <path d="M114,125 L116,138" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
              {/* Hanging scarf tail */}
              <path
                d="M110,133 L126,158 L112,163 L100,137 Z"
                fill="#b91c1c"
                stroke="#fef2f2"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Rosy cheeks */}
          <ellipse cx="59" cy="111" rx="8" ry="4.5" fill="#fecdd3" opacity="0.6" />
          <ellipse cx="121" cy="111" rx="8" ry="4.5" fill="#fecdd3" opacity="0.6" />

          {/* Big expressive eyes */}
          {isBlinking || pose === 'hit' ? (
            <g stroke="#1e1b4b" strokeWidth="3.8" strokeLinecap="round" fill="none">
              {pose === 'hit' ? (
                <>
                  <path d="M63,94 L73,100 L63,105" />
                  <path d="M117,94 L107,100 L117,105" />
                </>
              ) : (
                <>
                  <path d="M62,99 Q70,105 78,99" />
                  <path d="M102,99 Q110,105 118,99" />
                </>
              )}
            </g>
          ) : (
            <g>
              <circle cx="70" cy="98" r="8.2" fill="#1e1b4b" />
              <circle cx="110" cy="98" r="8.2" fill="#1e1b4b" />
              <circle cx="72.8" cy="95" r="3" fill="#ffffff" />
              <circle cx="112.8" cy="95" r="3" fill="#ffffff" />
              <circle cx="67.5" cy="101.5" r="1.4" fill="#ffffff" opacity="0.8" />
              <circle cx="107.5" cy="101.5" r="1.4" fill="#ffffff" opacity="0.8" />
            </g>
          )}

          {/* Mouth */}
          {pose === 'hit' ? (
            <ellipse cx="90" cy="115" rx="6.5" ry="7.5" fill="#1e1b4b" />
          ) : (
            <path
              d="M81,111 Q90,120 99,111"
              fill="none"
              stroke="#1e1b4b"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          )}

          {/* Hat */}
          {isRed ? (
            /* Red Santa Hat */
            <g>
              <path
                d="M48,59 Q86,10 134,36 Q124,52 132,60 Z"
                fill="#dc2626"
                stroke="#991b1b"
                strokeWidth="2"
              />
              <rect
                x="44"
                y="53"
                width="92"
                height="15"
                rx="7.5"
                fill="#fff8f0"
                stroke="#e2e8f0"
                strokeWidth="1.5"
              />
              <circle
                cx="136"
                cy="37"
                r="10"
                fill="#fff8f0"
                stroke="#e2e8f0"
                strokeWidth="1.5"
              />
            </g>
          ) : (
            /* Green Elf Hat with gold trim & jingle bell */
            <g>
              <path
                d="M46,60 Q92,6 134,58 Z"
                fill="#15803d"
                stroke="#14532d"
                strokeWidth="2"
              />
              <path
                d="M46,60 Q92,6 112,26"
                fill="none"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M43,58 L55,46 L67,58 L79,46 L91,58 L103,46 L115,58 L127,46 L137,58 Z"
                fill="#fbbf24"
                stroke="#d97706"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="94" cy="14" r="8.5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
              <circle cx="92" cy="12" r="2.2" fill="#fef3c7" />
            </g>
          )}

          {/* Throwing Arm + Snowball */}
          <motion.g
            animate={{ rotate: armRotate }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            style={{ transformOrigin: isRed ? '134px 132px' : '46px 132px' }}
          >
            <ellipse
              cx={isRed ? 142 : 38}
              cy={132}
              rx="16"
              ry="11.5"
              transform={`rotate(${isRed ? 18 : -18} ${isRed ? 142 : 38} 132)`}
              fill={isRed ? '#e55c5b' : '#3d8563'}
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="2.2"
            />
            {pose !== 'throw' && (
              <g>
                <circle
                  cx={isRed ? 156 : 24}
                  cy={124}
                  r="11"
                  fill="#f8fafc"
                  stroke="#bae6fd"
                  strokeWidth="2"
                />
                <circle cx={isRed ? 153 : 21} cy={121} r="3" fill="#ffffff" />
              </g>
            )}
          </motion.g>

          {/* Hit white flash overlay */}
          {pose === 'hit' && !prefersReducedMotion && (
            <path
              d="M42,88 C42,46 138,46 138,88 C148,118 148,158 134,174 C122,188 58,188 46,174 C32,158 32,118 42,88 Z"
              fill="#ffffff"
              opacity="0.38"
            />
          )}
        </svg>
      </motion.div>
    </button>
  );
}
