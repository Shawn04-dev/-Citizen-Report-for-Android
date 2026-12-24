interface ShieldMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ShieldMarkProps['size']>, { box: string; icon: string }> = {
  sm: { box: 'w-7 h-7 rounded-lg', icon: 'w-4 h-4' },
  md: { box: 'w-8 h-8 rounded-lg', icon: 'w-5 h-5' },
  lg: { box: 'w-14 h-14 rounded-2xl', icon: 'w-8 h-8' },
};

export function ShieldMark({ size = 'md', className = '' }: ShieldMarkProps) {
  const dims = SIZE_CLASSES[size];
  return (
    <span
      className={`inline-flex items-center justify-center bg-[#0B0D0F] shrink-0 ${dims.box} ${className}`}
      aria-hidden="true"
    >
      <svg
        className={dims.icon}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M16 3.5L6 7.5V14.5C6 21 10.3 26.8 16 28.5C21.7 26.8 26 21 26 14.5V7.5L16 3.5Z"
          stroke="#2BC48A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="14" r="3.2" fill="#2BC48A" />
        <path
          d="M16 17.2V20.2"
          stroke="#2BC48A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
