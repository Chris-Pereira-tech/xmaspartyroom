import { motion } from 'framer-motion';
import { FEATURES, type FeatureItem } from '../data/features';

interface FeaturePreviewProps {
  prefersReducedMotion: boolean;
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
          className="h-11 w-11"
          animate={
            prefersReducedMotion
              ? undefined
              : { rotate: [-4, 4, -4], y: [0, -2, 0] }
          }
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="8" y="18" width="32" height="22" rx="5" fill="#fb7185" />
          <rect x="6" y="13" width="36" height="8" rx="3" fill="#f43f5e" />
          <rect x="21" y="13" width="6" height="27" fill="#fde047" />
          <path
            d="M24 13 C18 6, 12 9, 16 13 M24 13 C30 6, 36 9, 32 13"
            fill="none"
            stroke="#fde047"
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
          className="h-11 w-11"
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.07, 1], y: [0, -2, 0] }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M14 10h20v12a10 10 0 01-20 0V10z"
            fill="#fbbf24"
            stroke="#fef3c7"
            strokeWidth="2"
          />
          <path
            d="M14 13H8c0 6 2 9 6 9M34 13h6c0 6-2 9-6 9"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="21" y="31" width="6" height="6" fill="#f59e0b" />
          <rect x="15" y="37" width="18" height="4" rx="2" fill="#fde68a" />
        </motion.svg>
      );

    case 'party-details':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-11 w-11"
          animate={
            prefersReducedMotion ? undefined : { y: [0, -3.5, 0] }
          }
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M24 6c-7.7 0-14 6.3-14 14 0 10.5 14 22 14 22s14-11.5 14-22c0-7.7-6.3-14-14-14z"
            fill="#34d399"
          />
          <circle cx="24" cy="20" r="5.5" fill="#064e3b" />
          <circle cx="24" cy="20" r="2.2" fill="#fef08a" />
        </motion.svg>
      );

    case 'photo-album':
      return (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-11 w-11"
          animate={
            prefersReducedMotion
              ? undefined
              : { rotate: [2, -3, 2], scale: [1, 1.04, 1] }
          }
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect
            x="9"
            y="8"
            width="30"
            height="32"
            rx="4"
            fill="#f8fafc"
            stroke="#cbd5e1"
            strokeWidth="2"
          />
          <rect x="13" y="12" width="22" height="17" rx="2" fill="#38bdf8" />
          <circle cx="29" cy="17" r="2.5" fill="#fef08a" />
          <path d="M13 29l7-7 5 5 4-4 6 6H13z" fill="#0284c7" />
        </motion.svg>
      );
  }
}

/**
 * Four festive cards previewing the upcoming Room features.
 * Fades and slides in on scroll while respecting `prefers-reduced-motion`.
 */
export function FeaturePreview({ prefersReducedMotion }: FeaturePreviewProps) {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative z-20 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28"
    >
      <div className="mb-10 text-center">
        <span className="inline-flex items-center rounded-full border border-rose-300/35 bg-rose-500/15 px-3 py-1 text-xs font-semibold tracking-wider text-rose-200 uppercase">
          Inside Every Room
        </span>
        <h2
          id="features-heading"
          className="font-display mt-3 text-3xl font-bold text-white sm:text-4xl"
        >
          Everything Your Holiday Party Needs
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200/90 sm:text-base">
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
            className="flex flex-col justify-between rounded-3xl border border-white/15 bg-slate-900/70 p-6 shadow-xl backdrop-blur-lg transition hover:border-white/30"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/60 shadow-inner"
                  style={{ boxShadow: `0 0 24px -8px ${feature.accentColor}` }}
                >
                  <AnimatedFeatureIcon
                    id={feature.id}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                </div>
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-amber-200">
                  {feature.badge}
                </span>
              </div>

              <h3 className="font-display mt-5 text-xl font-bold text-white">
                {feature.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-200/90">
                {feature.description}
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-3 text-xs font-semibold text-slate-300/80">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: feature.accentColor }}
              />
              Coming soon to party rooms
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
