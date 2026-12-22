interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom ClassRescue geometric emblem:
 * A rounded golden-amber shield framing a crisp 2x2 timetable grid
 * with a dynamic bottom-right rescue checkmark.
 */
export function BrandLogo({ size = 40, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="crGoldGrad"
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5C542" />
          <stop offset="55%" stopColor="#E09B18" />
          <stop offset="100%" stopColor="#B87306" />
        </linearGradient>
        <linearGradient
          id="crGloss"
          x1="12"
          y1="8"
          x2="44"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Rounded emblem base */}
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="16"
        fill="url(#crGoldGrad)"
      />
      {/* Top glossy highlight */}
      <path
        d="M20 4H44C52.8366 4 60 11.1634 60 20V25C49 30 16 32 4 25V20C4 11.1634 11.1634 4 20 4Z"
        fill="url(#crGloss)"
      />
      {/* Inner subtle border */}
      <rect
        x="5"
        y="5"
        width="54"
        height="54"
        rx="15"
        stroke="#FFF7D6"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />

      {/* Crisp timetable card outline */}
      <rect
        x="15"
        y="16"
        width="34"
        height="32"
        rx="6"
        fill="#27200F"
        fillOpacity="0.92"
      />
      {/* Header bar */}
      <rect x="19" y="20" width="26" height="4.5" rx="2" fill="#FDE68A" />
      {/* Binding ticks */}
      <rect x="22" y="12.5" width="3.5" height="7" rx="1.75" fill="#FFFBEB" />
      <rect x="38.5" y="12.5" width="3.5" height="7" rx="1.75" fill="#FFFBEB" />

      {/* 3 intact timetable slots */}
      <rect x="19" y="28" width="11.5" height="7" rx="2" fill="#FEF3C7" />
      <rect x="33.5" y="28" width="11.5" height="7" rx="2" fill="#FEF3C7" fillOpacity="0.72" />
      <rect x="19" y="37.5" width="11.5" height="7" rx="2" fill="#FEF3C7" fillOpacity="0.72" />

      {/* Rescued / verified check badge */}
      <circle cx="43.5" cy="43" r="10" fill="#10B981" stroke="#FFFBEB" strokeWidth="2.5" />
      <path
        d="M39 43L42 46L48 40"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
