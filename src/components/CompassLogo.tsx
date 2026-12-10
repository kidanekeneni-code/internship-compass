interface CompassLogoProps {
  className?: string;
}

export function CompassLogo({ className = '' }: CompassLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="16" cy="16" r="14" stroke="#214C3A" strokeWidth="1.75" fill="#E6EEE7" />
        <path
          d="M7 22C10.5 22 12.2 19.5 16 16C19.8 12.5 21.5 10 25 10"
          stroke="#214C3A"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeDasharray="2 2.5"
        />
        <polygon points="16,7.5 19.2,16 16,14.3 12.8,16" fill="#214C3A" />
        <polygon points="16,24.5 19.2,16 16,17.7 12.8,16" fill="#D47A58" />
        <circle cx="16" cy="16" r="1.5" fill="#FFFFFF" stroke="#214C3A" strokeWidth="1.2" />
      </svg>
      <span className="font-heading text-lg font-bold tracking-tight text-[#214C3A]">
        Internship Compass
      </span>
    </span>
  );
}
