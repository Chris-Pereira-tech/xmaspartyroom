const BULBS = [
  { color: '#FFC96B', glow: 'rgba(255,201,107,0.85)', group: 'a' },
  { color: '#F3C9D8', glow: 'rgba(243,201,216,0.85)', group: 'b' },
  { color: '#D6403F', glow: 'rgba(214,64,63,0.85)', group: 'a' },
  { color: '#FBD9C0', glow: 'rgba(251,217,192,0.85)', group: 'b' },
  { color: '#FFC96B', glow: 'rgba(255,201,107,0.85)', group: 'b' },
  { color: '#2F6B4F', glow: 'rgba(47,107,79,0.85)', group: 'a' },
  { color: '#F3C9D8', glow: 'rgba(243,201,216,0.85)', group: 'b' },
  { color: '#FFC96B', glow: 'rgba(255,201,107,0.85)', group: 'a' },
  { color: '#D6403F', glow: 'rgba(214,64,63,0.85)', group: 'b' },
  { color: '#FBD9C0', glow: 'rgba(251,217,192,0.85)', group: 'a' },
  { color: '#FFC96B', glow: 'rgba(255,201,107,0.85)', group: 'a' },
  { color: '#2F6B4F', glow: 'rgba(47,107,79,0.85)', group: 'b' },
  { color: '#F3C9D8', glow: 'rgba(243,201,216,0.85)', group: 'a' },
  { color: '#FFC96B', glow: 'rgba(255,201,107,0.85)', group: 'b' },
  { color: '#D6403F', glow: 'rgba(214,64,63,0.85)', group: 'a' },
  { color: '#FBD9C0', glow: 'rgba(251,217,192,0.85)', group: 'b' },
];

/**
 * Festive string of warm dusk Christmas lights across the top of the page.
 * Alternates in a slow cozy pattern (< 0.4 Hz) and respects reduced motion / hidden tab state.
 */
export function StringLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-30 h-14 overflow-hidden select-none"
    >
      <svg viewBox="0 0 1200 56" preserveAspectRatio="none" className="h-full w-full">
        <path
          d="M-10,6 Q75,24 150,8 T300,8 T450,8 T600,8 T750,8 T900,8 T1050,8 T1210,8"
          fill="none"
          stroke="#3b2d73"
          strokeWidth="2.8"
        />

        {BULBS.map((bulb, idx) => {
          const x = 38 + idx * 75;
          const sagOffset = idx % 2 === 0 ? 15 : 12;
          const animClass = bulb.group === 'a' ? 'animate-light-a' : 'animate-light-b';
          return (
            <g key={idx} className={animClass}>
              <circle cx={x} cy={sagOffset + 12} r="13" fill={bulb.glow} opacity="0.34" />
              <rect
                x={x - 3.5}
                y={sagOffset - 1}
                width="7"
                height="6"
                rx="1.5"
                fill="#4a3b86"
              />
              <ellipse cx={x} cy={sagOffset + 12} rx="6" ry="8.5" fill={bulb.color} />
              <ellipse
                cx={x - 1.8}
                cy={sagOffset + 9.5}
                rx="1.8"
                ry="3"
                fill="#ffffff"
                opacity="0.72"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
