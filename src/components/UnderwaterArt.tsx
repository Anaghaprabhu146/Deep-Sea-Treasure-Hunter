/**
 * Friendly, crisp underwater SVG illustrations and ambient underwater backdrop
 * shared across the Welcome screen, How to Play map, and both game modes.
 */

export function UnderwaterBackdrop() {
  const ambientBubbles = [
    { left: '8%', size: 12, duration: '19s', delay: '-4s' },
    { left: '21%', size: 8, duration: '16s', delay: '-11s' },
    { left: '37%', size: 14, duration: '22s', delay: '-7s' },
    { left: '64%', size: 10, duration: '17s', delay: '-14s' },
    { left: '79%', size: 16, duration: '21s', delay: '-3s' },
    { left: '92%', size: 9, duration: '18s', delay: '-9s' },
  ];

  return (
    <div className="underwater-backdrop" aria-hidden="true">
      <div className="underwater-backdrop__rays" />
      <div className="underwater-backdrop__bubbles">
        {ambientBubbles.map((bubble, index) => (
          <span
            key={index}
            className="underwater-backdrop__bubble"
            style={
              {
                left: bubble.left,
                width: `${bubble.size}px`,
                height: `${bubble.size}px`,
                '--bubble-duration': bubble.duration,
                '--bubble-delay': bubble.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <svg
        className="underwater-backdrop__seabed"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0 78 Q 220 42 460 76 T 940 68 T 1440 72 L 1440 120 L 0 120 Z"
          fill="#072236"
        />
        <path
          d="M0 94 Q 320 68 640 92 T 1240 82 L 1440 90 L 1440 120 L 0 120 Z"
          fill="#041522"
        />
      </svg>
    </div>
  );
}

export function SubmarineIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 140 96"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="20" cy="48" r="10" fill="rgba(94, 234, 212, 0.22)" />
      <circle cx="12" cy="36" r="5" fill="rgba(224, 242, 254, 0.45)" />
      {/* Periscope */}
      <path
        d="M66 28 V14 H80"
        stroke="#FDE68A"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Conning tower */}
      <rect x="52" y="24" width="32" height="18" rx="9" fill="#F59E0B" />
      {/* Propeller */}
      <ellipse cx="22" cy="52" rx="6" ry="15" fill="#FF8A75" />
      {/* Main hull */}
      <ellipse
        cx="72"
        cy="54"
        rx="48"
        ry="25"
        fill="#FFD166"
        stroke="#FEF3C7"
        strokeWidth="2.5"
      />
      {/* Accent trim */}
      <rect x="38" y="61" width="66" height="8" rx="4" fill="#F59E0B" />
      {/* Portholes */}
      <circle
        cx="90"
        cy="51"
        r="11"
        fill="#E0F2FE"
        stroke="#09263D"
        strokeWidth="3.5"
      />
      <circle cx="87" cy="47" r="3" fill="#FFFFFF" opacity="0.85" />
      <circle
        cx="60"
        cy="51"
        r="7.5"
        fill="#E0F2FE"
        stroke="#09263D"
        strokeWidth="3"
      />
    </svg>
  );
}

export function DiverIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 110"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="84" cy="22" r="5" fill="rgba(224, 242, 254, 0.45)" />
      <circle cx="94" cy="14" r="3.5" fill="rgba(224, 242, 254, 0.35)" />
      {/* Flippers */}
      <ellipse
        cx="42"
        cy="90"
        rx="10"
        ry="14"
        transform="rotate(-14 42 90)"
        fill="#FF8A75"
      />
      <ellipse
        cx="78"
        cy="90"
        rx="10"
        ry="14"
        transform="rotate(14 78 90)"
        fill="#FF8A75"
      />
      {/* Tank */}
      <rect
        x="43"
        y="38"
        width="34"
        height="18"
        rx="8"
        fill="#FBBF24"
        stroke="#FEF3C7"
        strokeWidth="2"
      />
      {/* Arms */}
      <path
        d="M42 56 Q25 63 24 73"
        stroke="#38BDF8"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M78 56 Q95 63 96 73"
        stroke="#38BDF8"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Wetsuit torso */}
      <rect
        x="40"
        y="46"
        width="40"
        height="36"
        rx="15"
        fill="#0284C7"
        stroke="#E0F2FE"
        strokeWidth="2.5"
      />
      <rect x="46" y="59" width="28" height="7" rx="3.5" fill="#5EEAD4" />
      {/* Head & mask */}
      <circle
        cx="60"
        cy="31"
        r="17"
        fill="#FDE68A"
        stroke="#09263D"
        strokeWidth="2.5"
      />
      <rect
        x="46"
        y="22"
        width="28"
        height="14"
        rx="6"
        fill="#E0F2FE"
        stroke="#0E7490"
        strokeWidth="3"
      />
      <circle cx="54" cy="29" r="2.2" fill="#061826" />
      <circle cx="66" cy="29" r="2.2" fill="#061826" />
      <circle cx="60" cy="40" r="4" fill="#FBBF24" />
    </svg>
  );
}

export function PearlShellIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="48" cy="48" r="38" fill="rgba(94, 234, 212, 0.14)" />
      <path
        d="M48 76 C18 66 18 32 48 22 C78 32 78 66 48 76 Z"
        fill="#FF9E8A"
        stroke="#FFF1E6"
        strokeWidth="2.5"
      />
      <path
        d="M48 72 L35 29 M48 72 L48 24 M48 72 L61 29"
        stroke="rgba(255,241,230,0.65)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle
        cx="48"
        cy="53"
        r="12"
        fill="#F8FAFC"
        stroke="#FEF08A"
        strokeWidth="2.5"
      />
      <circle cx="44" cy="49" r="3.5" fill="#FFFFFF" />
    </svg>
  );
}

export function TreasureChestIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="48" cy="48" r="38" fill="rgba(255, 209, 102, 0.16)" />
      <rect
        x="21"
        y="40"
        width="54"
        height="34"
        rx="8"
        fill="#B45309"
        stroke="#FDE68A"
        strokeWidth="2.5"
      />
      <rect
        x="19"
        y="28"
        width="58"
        height="16"
        rx="7"
        fill="#D97706"
        stroke="#FDE68A"
        strokeWidth="2.5"
      />
      <rect x="42" y="39" width="12" height="14" rx="3" fill="#FEF08A" />
      <circle cx="33" cy="21" r="4" fill="#5EEAD4" />
      <circle cx="63" cy="20" r="3" fill="#FFD166" />
    </svg>
  );
}

export function CoralStarIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="48" cy="48" r="38" fill="rgba(255, 138, 117, 0.16)" />
      <path
        d="M48 18 L55 37 L75 37 L59 49 L65 69 L48 57 L31 69 L37 49 L21 37 L41 37 Z"
        fill="#FB923C"
        stroke="#FEF3C7"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="39" r="2.5" fill="#FEF3C7" />
      <circle cx="39" cy="46" r="2.2" fill="#FEF3C7" />
      <circle cx="57" cy="46" r="2.2" fill="#FEF3C7" />
    </svg>
  );
}

export function CompassIllustration({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="48"
        cy="48"
        r="34"
        fill="#0D3652"
        stroke="#5EEAD4"
        strokeWidth="3"
      />
      <circle
        cx="48"
        cy="48"
        r="24"
        stroke="rgba(186,230,253,0.35)"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <path d="M48 24 L56 48 L48 44 L40 48 Z" fill="#FFD166" />
      <path d="M48 72 L56 48 L48 52 L40 48 Z" fill="#FF8A75" />
      <circle cx="48" cy="48" r="4" fill="#F3FBFF" />
    </svg>
  );
}
