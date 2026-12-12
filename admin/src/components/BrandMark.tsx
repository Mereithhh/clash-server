export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="none">
        {/* Outer pixel body */}
        <rect x="2" y="3" width="12" height="10" fill="#2c6bed" />
        <rect x="3" y="2" width="10" height="12" fill="#2c6bed" />
        {/* Top antenna */}
        <rect x="7" y="0" width="2" height="2" fill="#e08214" />
        <rect x="6" y="1" width="4" height="1" fill="#ffd43b" />
        {/* Screen face */}
        <rect x="4" y="4" width="8" height="6" fill="#13172b" />
        {/* Happy pixel eyes / LEDs */}
        <rect x="5" y="6" width="2" height="2" fill="#38d9a9" />
        <rect x="9" y="6" width="2" height="2" fill="#38d9a9" />
        {/* Smile / packet pulse */}
        <rect x="7" y="8" width="2" height="1" fill="#ffd43b" />
        {/* Bottom LED slots */}
        <rect x="4" y="11" width="2" height="1" fill="#ffd43b" />
        <rect x="7" y="11" width="2" height="1" fill="#38d9a9" />
        <rect x="10" y="11" width="2" height="1" fill="#ff6b6b" />
        {/* Side ears */}
        <rect x="1" y="6" width="1" height="4" fill="#1d1b2a" />
        <rect x="14" y="6" width="1" height="4" fill="#1d1b2a" />
      </svg>
    </span>
  );
}
