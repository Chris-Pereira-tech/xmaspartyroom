const BULBS = [
  { color: '#ff3b5c', glow: 'rgba(255,59,92,0.85)', group: 'a' },
  { color: '#fbbf24', glow: 'rgba(251,191,36,0.85)', group: 'b' },
  { color: '#34d399', glow: 'rgba(52,211,153,0.85)', group: 'a' },
  { color: '#38bdf8', glow: 'rgba(56,189,248,0.85)', group: 'b' },
  { color: '#ff3b5c', glow: 'rgba(255,59,92,0.85)', group: 'b' },
  { color: '#fbbf24', glow: 'rgba(251,191,36,0.85)', group: 'a' },
  { color: '#34d399', glow: 'rgba(52,211,153,0.85)', group: 'b' },
  { color: '#ff7eb6', glow: 'rgba(255,126,182,0.85)', group: 'a' },
  { color: '#fbbf24', glow: 'rgba(251,191,36,0.85)', group: 'b' },
  { color: '#38bdf8', glow: 'rgba(56,189,248,0.85)', group: 'a' },
  { color: '#ff3b5c', glow: 'rgba(255,59,92,0.85)', group: 'a' },
  { color: '#34d399', glow: 'rgba(52,211,153,0.85)', group: 'b' },
  { color: '#fbbf24', glow: 'rgba(251,191,36,0.85)', group: 'a' },
  { color: '#ff3b5c', glow: 'rgba(255,59,92,0.85)', group: 'b' },
  { color: '#38bdf8', glow: 'rgba(56,189,248,0.85)', group: 'a' },
  { color: '#34d399', glow: 'rgba(52,211,153,0.85)', group: 'b' },
];

/**
 * Festive string of Christmas lights draped across the top of the page.
 * Alternates in a slow cozy pattern (< 0.4 Hz) and respects reduced motion / hidden tab state.
 */
export function StringLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-30 h-14 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1200 56"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        {/* Scalloped dark-pine wire */}
        <path
          d="M-10,6 Q75,24 150,8 T300,8 T450,8 T600,8 T750,8 T900,8 T1050,8 T1210,8"
          fill="none"
          stroke="#1e293b"
          strokeWidth="3"
        />

        {BULBS.map((bulb, idx) => {
          const x = 38 + idx * 75;
          const sagOffset = idx % 2 === 0 ? 15 : 12;
          const animClass = bulb.group === 'a' ? 'animate-light-a' : 'animate-light-b';
          return (
            <g key={idx} className={animClass}>
              {/* Soft outer halo */}
              <circle
                cx={x}
                cy={sagOffset + 12}
                r="13"
                fill={bulb.glow}
                opacity="0.28"
              />
              {/* Socket cap */}
              <rect
                x={x - 3.5}
                y={sagOffset - 1}
                width="7"
                height="6"
                rx="1.5"
                fill="#334155"
              />
              {/* Bulb body */}
              <ellipse
                cx={x}
                cy={sagOffset + 12}
                rx="6"
                ry="8.5"
                fill={bulb.color}
              />
              {/* Glossy highlight */}
              <ellipse
                cx={x - 1.8}
                cy={sagOffset + 9.5}
                rx="1.8"
                ry="3"
                fill="#ffffff"
                opacity="0.65"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
