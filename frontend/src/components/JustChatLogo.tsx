interface JustChatLogoProps {
  size?: number;
  className?: string;
}

export function JustChatLogo({ size = 36, className }: JustChatLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id="jc-logo-grad" x1="4" y1="4" x2="32" y2="32">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#jc-logo-grad)" />
      <path
        d="M10 11.5c0-1.38 1.12-2.5 2.5-2.5h11c1.38 0 2.5 1.12 2.5 2.5v7.5c0 1.38-1.12 2.5-2.5 2.5H18l-4.5 3.5V21.5h-1C11.12 21.5 10 20.38 10 19V11.5z"
        fill="white"
        fillOpacity="0.95"
      />
      <circle cx="14.5" cy="15.25" r="1.25" fill="#6366f1" />
      <circle cx="18" cy="15.25" r="1.25" fill="#6366f1" />
      <circle cx="21.5" cy="15.25" r="1.25" fill="#6366f1" />
    </svg>
  );
}
