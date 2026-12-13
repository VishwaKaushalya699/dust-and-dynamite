// High-contrast red, warm gold, and ink-black Western cover-art outlaw portrait
export default function OutlawPortrait({ className = 'w-14 h-14' }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-label="Outlaw Gunslinger Portrait"
    >
      <defs>
        <linearGradient id="rdrBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9e1914" />
          <stop offset="65%" stopColor="#c42b1c" />
          <stop offset="100%" stopColor="#e89c3a" />
        </linearGradient>
      </defs>

      {/* Crimson & Warm Gold Western Backdrop */}
      <rect width="120" height="120" rx="8" fill="url(#rdrBg)" />
      <circle cx="60" cy="58" r="46" fill="#f5b951" opacity="0.28" />

      {/* Crimson Coat & Shoulders */}
      <path d="M12 120 L22 86 L46 78 L74 78 L98 86 L108 120 Z" fill="#140907" />
      <path d="M24 120 L30 88 L60 82 L90 88 L96 120 Z" fill="#8f1814" />

      {/* Brown Leather Bandolier with Brass Cartridges */}
      <path d="M26 86 L78 120 L94 120 L38 82 Z" fill="#4a2612" stroke="#140907" strokeWidth="2" />
      <rect x="40" y="92" width="5" height="9" rx="1" transform="rotate(-32 40 92)" fill="#f0bd54" />
      <rect x="52" y="100" width="5" height="9" rx="1" transform="rotate(-32 52 100)" fill="#f0bd54" />
      <rect x="64" y="108" width="5" height="9" rx="1" transform="rotate(-32 64 108)" fill="#f0bd54" />

      {/* Dark Neckerchief */}
      <path d="M40 76 L60 92 L80 76 L60 72 Z" fill="#160d0b" />

      {/* Rugged Bearded Face */}
      <path d="M40 44 L80 44 L78 72 L60 84 L42 72 Z" fill="#e6ad7a" stroke="#140907" strokeWidth="2.5" />
      {/* Ink-Black Beard & Mustache */}
      <path d="M41 56 Q60 66 79 56 L77 73 L60 85 L43 73 Z" fill="#1b100c" />
      <path d="M45 58 Q60 53 75 58 Q68 65 60 63 Q52 65 45 58 Z" fill="#120907" />

      {/* Eyes under Hat Shadow */}
      <path d="M42 46 L78 46 L76 53 L44 53 Z" fill="#140907" opacity="0.4" />
      <circle cx="51" cy="51" r="2.2" fill="#140907" />
      <circle cx="69" cy="51" r="2.2" fill="#140907" />

      {/* Glowing Cigar */}
      <line x1="64" y1="64" x2="86" y2="61" stroke="#f2e2c4" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="87" cy="61" r="2.6" fill="#ff6a1a" />

      {/* Wide-Brim Weathered Cowboy Hat & Braided Band */}
      <path d="M36 40 L43 16 L60 21 L77 16 L84 40 Z" fill="#1e120d" stroke="#0d0705" strokeWidth="2" />
      <rect x="37" y="34" width="46" height="5" fill="#8f5327" />
      <path d="M10 42 Q60 32 110 42 Q60 49 10 42 Z" fill="#140b08" stroke="#f0bd54" strokeWidth="1.2" />

      {/* Ink-Black Outer Frame */}
      <rect x="1.5" y="1.5" width="117" height="117" rx="7" fill="none" stroke="#140907" strokeWidth="3" />
    </svg>
  )
}
