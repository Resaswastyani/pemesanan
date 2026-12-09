export function Monogram({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="none" stroke={color} strokeWidth="2.5" />
      <circle cx="32" cy="32" r="22" fill="none" stroke={color} strokeWidth="1" opacity=".55" />
      <text x="32" y="38" textAnchor="middle" fill={color} fontFamily="var(--font-serif)" fontStyle="italic" fontWeight="700" fontSize="22">
        azy
      </text>
      <path d="M26 44 q6 3.5 12 0" stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display leading-none tracking-tight ${className}`}>
      <i className="font-medium">azy</i>
      <b className="font-black">coffee</b>
      <sup className="ml-0.5 align-super text-[0.45em] font-sans font-bold">®</sup>
    </span>
  );
}

export default function Logo({ className = "", mono = true }: { className?: string; mono?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {mono && <Monogram className="h-8 w-8" />}
      <Wordmark className="text-2xl" />
    </span>
  );
}
