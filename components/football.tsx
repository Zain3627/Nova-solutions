// Football drawings. All decoration, hidden from screen readers.

// Faint markings of a whole pitch seen from above, goals at the top and bottom.
// They take the text colour, so they show in the dark and the light theme.
export function PitchLines({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 700 800" preserveAspectRatio="xMidYMid meet" className={`pointer-events-none opacity-[0.07] ${className}`} fill="none" stroke="currentColor" strokeWidth="3">
      <rect x="30" y="30" width="640" height="740" />
      <path d="M30 400h640" />
      <circle cx="350" cy="400" r="95" />
      <circle cx="350" cy="400" r="5" fill="currentColor" />
      <path d="M160 30v130h380V30M265 30v50h170V30M160 770V640h380v130M265 770v-50h170v50" />
      <path d="M280 160a80 80 0 0 0 140 0M280 640a80 80 0 0 1 140 0" />
    </svg>
  );
}

// The patch of grass the coaches stand on.
export function GrassPatch() {
  return (
    <svg aria-hidden viewBox="0 0 400 110" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 -z-10 h-24 w-full">
      <defs>
        <clipPath id="grass-patch">
          <ellipse cx="200" cy="55" rx="196" ry="50" />
        </clipPath>
      </defs>
      <g clipPath="url(#grass-patch)">
        <rect width="400" height="110" fill="var(--ready)" />
        {[0, 80, 160, 240, 320].map((x) => (
          <rect key={x} x={x} width="40" height="110" fill="white" opacity="0.12" />
        ))}
      </g>
      <ellipse cx="200" cy="55" rx="196" ry="50" fill="none" stroke="var(--edge)" strokeWidth="4" />
      <ellipse cx="200" cy="55" rx="80" ry="20" fill="none" stroke="white" strokeWidth="2" opacity="0.8" />
      <path d="M200 6v98" stroke="white" strokeWidth="2" opacity="0.8" />
    </svg>
  );
}

export function Ball({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={className}>
      <circle cx="32" cy="32" r="29" fill="white" stroke="var(--edge)" strokeWidth="4" />
      <path d="M32 21 42.5 28.6 38.5 41h-13l-4-12.4Z" fill="var(--edge)" />
      <path d="M32 21V5M42.5 28.6 57 23M38.5 41 48 55M25.5 41 16 55M21.5 28.6 7 23" stroke="var(--edge)" strokeWidth="3" />
    </svg>
  );
}
