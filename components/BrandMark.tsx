export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect className="brand-mark-plate" x="1" y="1" width="30" height="30" rx="9" />
      <path className="brand-mark-hex" d="M16 6.5 24.5 11v10L16 25.5 7.5 21V11L16 6.5Z" />
      <circle cx="16" cy="16" r="3.2" fill="#8b7cff" />
      <path
        className="brand-mark-rays"
        d="M16 9.2v3.2M16 19.6v3.2M9.8 16h3.2M19 16h3.2"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
