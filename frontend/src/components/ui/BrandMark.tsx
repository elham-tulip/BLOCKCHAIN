interface BrandMarkProps {
  className?: string;
}

/**
 * Simple, timeless geometric mark evoking an open book / rising horizon.
 * Rendered inline with zero network overhead.
 */
export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#174C3C" />
      <path
        d="M9 22.5C12.2 20.8 15.1 20.8 18 22.8C20.9 20.8 23.8 20.8 27 22.5V12.5C23.8 10.9 20.9 10.9 18 12.8C15.1 10.9 12.2 10.9 9 12.5V22.5Z"
        stroke="#F5F1E8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M18 12.8V22.8" stroke="#F5F1E8" strokeWidth="1.6" />
      <circle cx="18" cy="26.2" r="1.7" fill="#C69B52" />
    </svg>
  );
}
