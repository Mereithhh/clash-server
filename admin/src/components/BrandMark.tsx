export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="brand-mark"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 20 20"
        fill="none"
      >
        <path
          d="M4.5 14.5C4.5 10.5 7.5 10 10 10C12.5 10 15.5 9.5 15.5 5.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="4.5" cy="14.5" r="2.2" fill="currentColor" />
        <circle cx="15.5" cy="5.5" r="2.2" fill="currentColor" />
        <circle cx="15.5" cy="14.5" r="1.8" fill="currentColor" fillOpacity="0.55" />
        <path
          d="M10 10C12.2 10 13.8 11.4 14.8 13.1"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </svg>
    </span>
  );
}
