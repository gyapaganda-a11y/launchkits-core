export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <div
      className={`rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size * 0.85}
        height={size * 0.85}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Front-facing galleon — symmetric, TPB-inspired */}

        {/* Center mast */}
        <rect x="38" y="4" width="4" height="44" rx="2" fill="white" opacity="0.9" />

        {/* Crow's nest / top platform */}
        <rect x="33" y="4" width="14" height="3" rx="1.5" fill="white" opacity="0.8" />

        {/* Main sail — large rectangle */}
        <rect x="18" y="10" width="44" height="28" rx="2" fill="white" opacity="0.25" />
        {/* Sail horizontal beam top */}
        <rect x="16" y="9" width="48" height="3" rx="1.5" fill="white" opacity="0.7" />
        {/* Sail horizontal beam bottom */}
        <rect x="18" y="37" width="44" height="2.5" rx="1.25" fill="white" opacity="0.5" />

        {/* { } on the sail */}
        <text x="24" y="30" fontFamily="monospace" fontSize="18" fontWeight="bold" fill="white" opacity="0.85">&#123; &#125;</text>

        {/* Left rigging lines */}
        <line x1="16" y1="10" x2="10" y2="48" stroke="white" strokeWidth="1.2" opacity="0.3" />
        <line x1="16" y1="10" x2="20" y2="48" stroke="white" strokeWidth="1" opacity="0.2" />

        {/* Right rigging lines */}
        <line x1="64" y1="10" x2="70" y2="48" stroke="white" strokeWidth="1.2" opacity="0.3" />
        <line x1="64" y1="10" x2="60" y2="48" stroke="white" strokeWidth="1" opacity="0.2" />

        {/* Hull — front-facing curved body */}
        <path
          d="M8 50C8 50 12 46 40 46C68 46 72 50 72 50L68 60C68 60 58 64 40 64C22 64 12 60 12 60L8 50Z"
          fill="white"
          opacity="0.9"
        />

        {/* Hull accent stripe */}
        <path
          d="M14 52C14 52 22 49 40 49C58 49 66 52 66 52L64 56C64 56 56 59 40 59C24 59 16 56 16 56L14 52Z"
          fill="white"
          opacity="0.15"
        />

        {/* Hull portholes */}
        <circle cx="28" cy="54" r="2" fill="white" opacity="0.3" />
        <circle cx="40" cy="54" r="2" fill="white" opacity="0.3" />
        <circle cx="52" cy="54" r="2" fill="white" opacity="0.3" />

        {/* Bowsprit — front spar pointing up-center */}
        <line x1="40" y1="46" x2="40" y2="42" stroke="white" strokeWidth="2" opacity="0.5" />

        {/* Waves */}
        <path
          d="M2 66C7 63 12 66 17 63C22 60 27 66 32 63C37 60 42 66 47 63C52 60 57 66 62 63C67 60 72 66 78 63"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.4"
        />
        <path
          d="M4 72C9 69 14 72 19 69C24 66 29 72 34 69C39 66 44 72 49 69C54 66 59 72 64 69C69 66 74 72 78 70"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
          opacity="0.2"
        />
      </svg>
    </div>
  )
}

export function LogoSmall({ size = 20 }: { size?: number }) {
  return <Logo size={size} />
}
