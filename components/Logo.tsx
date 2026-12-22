export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="8" fill="#0b6e4f" />
      {[6, 11, 16, 21].map((x) => <rect key={x} x={x} y="18" width="3" height="9" fill="#fff" />)}
      <circle cx="22" cy="8" r="2.4" fill="#fde68a" />
      <path d="M22 11v4l-3 3M22 15l3 3" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
