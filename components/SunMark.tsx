interface SunMarkProps {
  className?: string;
}

export function SunMark({ className = "" }: SunMarkProps) {
  return (
    <svg
      className={`sun-mark ${className}`.trim()}
      viewBox="0 0 260 116"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="sun-mark-glow" cx="50%" cy="100%" r="72%">
          <stop offset="0%" stopColor="#F2A93B" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#F2A93B" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F2A93B" stopOpacity="0" />
        </radialGradient>
        <clipPath id="sun-mark-clip">
          <rect x="0" y="0" width="260" height="104" />
        </clipPath>
      </defs>
      <g clipPath="url(#sun-mark-clip)">
        <circle cx="130" cy="104" r="86" fill="url(#sun-mark-glow)" />
        <circle cx="130" cy="104" r="44" fill="#F2A93B" />
      </g>
      <line
        x1="8"
        y1="104"
        x2="252"
        y2="104"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <line
        x1="78"
        y1="110"
        x2="182"
        y2="110"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.32"
      />
    </svg>
  );
}
