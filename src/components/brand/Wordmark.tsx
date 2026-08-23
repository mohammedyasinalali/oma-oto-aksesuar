export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 72"
      role="img"
      aria-label="OMA Oto Aksesuar"
      className={className}
    >
      {/* racing swoosh arc above the letters */}
      <path
        d="M14 40 C 40 8, 160 8, 186 40"
        fill="none"
        stroke="#000000"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M14 40 C 40 8, 160 8, 186 40"
        fill="none"
        stroke="#EA1B25"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* bubble wordmark */}
      <text
        x="100"
        y="66"
        textAnchor="middle"
        fontFamily="var(--font-heading)"
        fontSize="46"
        fontWeight="700"
        fill="#EA1B25"
        stroke="#000000"
        strokeWidth="5"
        paintOrder="stroke"
        letterSpacing="1"
      >
        OMA
      </text>
    </svg>
  );
}
