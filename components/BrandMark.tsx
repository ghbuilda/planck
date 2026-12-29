export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#141228" stroke="rgba(196,184,255,0.35)" />
      <path
        d="M16 6.5 24.5 11v10L16 25.5 7.5 21V11L16 6.5Z"
        fill="none"
        stroke="#c4b8ff"
        strokeWidth="1.4"
      />
      <circle cx="16" cy="16" r="3.2" fill="#8b7cff" />
      <path d="M16 9.2v3.2M16 19.6v3.2M9.8 16h3.2M19 16h3.2" stroke="#e4c07a" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
