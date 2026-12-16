import { useState } from 'react';
import { motion } from 'framer-motion';
import { FEATURES, type FeatureItem } from '../data/features';

interface FeaturePreviewProps {
  prefersReducedMotion: boolean;
}

const SAMPLE_MATCHES = ['Maya', 'Liam', 'Grandma Jo', 'Sam', 'Chloe'];

const CHIT_ANGLES = [-28, -14, 0, 14, 28];
const CHIT_OFFSETS_X = [-54, -27, 0, 27, 54];

function SecretSantaMiniDemo({ prefersReducedMotion }: { prefersReducedMotion: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [drawCount, setDrawCount] = useState(0);

  const handleToggleDemo = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsShaking(true);
    setDrawCount((c) => c + 1);
    const delay = prefersReducedMotion ? 0 : 280;
    window.setTimeout(() => {
      setIsShaking(false);
      setIsOpen(true);
    }, delay);
  };

  const pickedName = SAMPLE_MATCHES[drawCount % SAMPLE_MATCHES.length];

  return (
    <div className="mt-4 rounded-2xl border border-[#8b7fc7]/35 bg-[#f7f2fc]/90 p-3.5 shadow-inner">
      <div className="flex items-center justify-between gap-2">
        <span className="font-condensed text-[11px] font-bold tracking-wider text-[#5b4b9a] uppercase">
          Interactive Demo
        </span>
        <span className="font-condensed text-[11px] font-semibold text-[#3b2d73]">
          {isOpen ? 'Tap to reset' : 'Tap box to draw!'}
        </span>
      </div>

      <button
        type="button"
        onClick={handleToggleDemo}
        aria-expanded={isOpen}
        aria-label={
          isOpen
            ? `Secret Santa draw revealed ${pickedName}. Tap to reset.`
            : 'Tap Secret Santa box to fan out 5 chits and flip one over'
        }
        className="relative mt-2 flex h-32 w-full cursor-pointer items-end justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#ede6f8] to-[#fbd9c0]/65 pb-2.5 transition hover:brightness-[0.98]"
      >
        {/* 5 Folded Chits Fanning Out cleanly above the box */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-11 z-20 flex items-center justify-center"
        >
          {CHIT_ANGLES.map((angle, idx) => {
            const isPicked = idx === 2;
            const targetX = isOpen ? CHIT_OFFSETS_X[idx] : 0;
            const targetY = isOpen ? (isPicked ? -38 : -18) : 10;
            const targetRot = isOpen ? angle : 0;

            return (
              <motion.div
                key={idx}
                initial={false}
                animate={{
                  x: targetX,
                  y: targetY,
                  rotate: targetRot,
                  scale: isOpen ? (isPicked ? 1.1 : 0.92) : 0.45,
                  opacity: isOpen ? 1 : 0,
                  rotateY: isOpen && isPicked ? 180 : 0,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.48,
                  delay: prefersReducedMotion ? 0 : idx * 0.04,
                  type: 'spring',
                  stiffness: 260,
                  damping: 20,
                }}
                style={{
                  transformStyle: 'preserve-3d',
                  zIndex: isPicked ? 30 : 10 + Math.abs(2 - idx),
                }}
                className="absolute h-11 w-9"
              >
                {/* Front of folded chit */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0 flex items-center justify-center rounded-lg border border-[#5b4b9a]/40 bg-white shadow-sm"
                >
                  <span className="h-1 w-4 rounded-full bg-[#8b7fc7]/60" />
                </div>

                {/* Flipped back of the selected center chit */}
                {isPicked && (
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute -inset-x-4 inset-y-0 flex flex-col items-center justify-center rounded-xl border-2 border-[#ffc96b] bg-[#5b4b9a] px-2 text-center text-white shadow-lg"
                  >
                    <span className="font-condensed text-[9px] tracking-wider text-[#ffc96b] uppercase">
                      Match
                    </span>
                    <span className="text-xs leading-tight font-extrabold whitespace-nowrap">
                      {pickedName}
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Gift / Chit Box */}
        <div className={`relative z-10 flex flex-col items-center ${isShaking ? 'animate-box-shake' : ''}`}>
          <svg aria-hidden="true" viewBox="0 0 64 46" className="h-11 w-16 drop-shadow">
            {/* Lid lifts slightly when fanned out */}
            <g transform={isOpen ? 'translate(0, -4) rotate(-6 32 14)' : 'translate(0, 0)'}>
              <rect x="6" y="8" width="52" height="10" rx="3" fill="#d6403f" />
              <rect x="28" y="8" width="8" height="10" fill="#ffc96b" />
              <path
                d="M32 8 C24 1, 17 4, 22 8 M32 8 C40 1, 47 4, 42 8"
                fill="none"
                stroke="#ffc96b"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
            {/* Base */}
            <rect x="10" y="18" width="44" height="24" rx="4" fill="#b82f2e" />
            <rect x="28" y="18" width="8" height="24" fill="#ffc96b" />
          </svg>
        </div>
      </button>
    </div>
  );
}

function AnimatedFeatureIcon({
  id,
  prefersReducedMotion,
}: {
  id: FeatureItem['id'];
  prefersReducedMotion: boolean;
}) {
  switch (id) {
    case 'secret-santa':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-10 w-10"
          animate={prefersReducedMotion ? undefined : { rotate: [-4, 4, -4], y: [0, -2, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="8" y="18" width="32" height="22" rx="5" fill="#d6403f" />
          <rect x="6" y="13" width="36" height="8" rx="3" fill="#b82f2e" />
          <rect x="21" y="13" width="6" height="27" fill="#ffc96b" />
          <path
            d="M24 13 C18 6, 12 9, 16 13 M24 13 C30 6, 36 9, 32 13"
            fill="none"
            stroke="#ffc96b"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </motion.svg>
      );

    case 'games-board':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-10 w-10"
          animate={prefersReducedMotion ? undefined : { scale: [1, 1.07, 1], y: [0, -2, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M14 10h20v12a10 10 0 01-20 0V10z"
            fill="#ffc96b"
            stroke="#5b4b9a"
            strokeWidth="2"
          />
          <path
            d="M14 13H8c0 6 2 9 6 9M34 13h6c0 6-2 9-6 9"
            fill="none"
            stroke="#5b4b9a"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="21" y="31" width="6" height="6" fill="#d99a32" />
          <rect x="15" y="37" width="18" height="4" rx="2" fill="#5b4b9a" />
        </motion.svg>
      );

    case 'party-details':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-10 w-10"
          animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M24 6c-7.7 0-14 6.3-14 14 0 10.5 14 22 14 22s14-11.5 14-22c0-7.7-6.3-14-14-14z"
            fill="#2f6b4f"
          />
          <circle cx="24" cy="20" r="5.5" fill="#ffffff" />
          <circle cx="24" cy="20" r="2.4" fill="#d6403f" />
        </motion.svg>
      );

    case 'photo-album':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-10 w-10"
          animate={
            prefersReducedMotion ? undefined : { rotate: [2, -3, 2], scale: [1, 1.04, 1] }
          }
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect
            x="9"
            y="8"
            width="30"
            height="32"
            rx="4"
            fill="#ffffff"
            stroke="#8b7fc7"
            strokeWidth="2.2"
          />
          <rect x="13" y="12" width="22" height="17" rx="2" fill="#8b7fc7" />
          <circle cx="29" cy="17" r="2.5" fill="#ffc96b" />
          <path d="M13 29l7-7 5 5 4-4 6 6H13z" fill="#5b4b9a" />
        </motion.svg>
      );
  }
}

/**
 * "What's inside a room" section featuring 4 frosted-glass cards in the dusk palette,
 * including an interactive Secret Santa chit-box fan-out & flip demo.
 */
export function FeaturePreview({ prefersReducedMotion }: FeaturePreviewProps) {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative z-20 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28"
    >
      <div className="mb-10 flex flex-col items-center text-center">
        <span className="font-condensed inline-flex items-center rounded-full border border-white/80 bg-[#5b4b9a] px-3.5 py-1 text-xs font-semibold tracking-widest text-white uppercase shadow-sm">
          Room Preview
        </span>
        <h2
          id="features-heading"
          className="font-script mt-3 text-3xl text-white drop-shadow-[0_4px_16px_rgba(36,25,77,0.48)] sm:text-5xl"
        >
          What&apos;s inside a room
        </h2>
        <p className="mt-3 max-w-xl rounded-2xl border border-white/35 bg-[#5b4b9a]/70 px-4 py-2 text-sm font-semibold text-white shadow-sm backdrop-blur-xs sm:text-base">
          Spin up one cozy link for your family, flatmates, or office crew—no messy group chats required.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {FEATURES.map((feature, idx) => (
          <motion.article
            key={feature.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.48,
              delay: prefersReducedMotion ? 0 : idx * 0.08,
              ease: 'easeOut',
            }}
            className="flex flex-col justify-between rounded-3xl border-2 border-white/85 bg-white/70 p-5 shadow-[0_18px_45px_rgba(36,25,77,0.16)] backdrop-blur-xl transition hover:border-white sm:p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-15 w-15 items-center justify-center rounded-2xl border border-[#8b7fc7]/35 bg-white/90 shadow-sm">
                  <AnimatedFeatureIcon
                    id={feature.id}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                </div>
                <span className="font-condensed rounded-full bg-[#5b4b9a] px-3 py-1 text-xs font-bold tracking-wider text-white uppercase">
                  {feature.badge}
                </span>
              </div>

              <h3 className="mt-4 text-xl font-extrabold text-[#24194d]">
                {feature.title}
              </h3>

              <p className="mt-2 text-sm font-medium leading-relaxed text-[#3b2d73]">
                {feature.description}
              </p>

              {feature.id === 'secret-santa' && (
                <SecretSantaMiniDemo prefersReducedMotion={prefersReducedMotion} />
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-[#5b4b9a]/15 pt-3 text-xs font-bold text-[#5b4b9a]">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    feature.id === 'secret-santa'
                      ? '#d6403f'
                      : feature.id === 'games-board'
                      ? '#ffc96b'
                      : feature.id === 'party-details'
                      ? '#2f6b4f'
                      : '#8b7fc7',
                }}
              />
              Included in every party room
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
