export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" className="fill-primary-soft" />
      <path
        d="M11 23.5C11 17.5 14.5 12 20.5 11.5L18 18.5L24.5 16C23.5 21.5 18 25 12 25L11 23.5Z"
        className="fill-primary"
      />
      <circle cx="24.5" cy="11.5" r="3.5" className="fill-couple-pink" />
    </svg>
  );
}
