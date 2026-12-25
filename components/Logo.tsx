/** A pedestrian signal head: the walking figure above the countdown. */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect x="1" y="1" width="30" height="30" fill="#0e1114" stroke="#f2b705" strokeWidth="2" />
      <circle cx="12" cy="7.5" r="2.2" fill="#fff" />
      <path d="M12 10.5l-1 6 3 3.5v4.5M11 16.5l-3 6M11.5 12l3.5 2.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <text x="22.5" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#f28b42" fontFamily="monospace">26</text>
    </svg>
  );
}
