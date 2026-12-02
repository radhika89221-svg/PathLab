import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#9B7CFF] text-[#10111B] hover:bg-[#AE94FF] font-semibold border border-transparent',
  secondary:
    'bg-[#222538] text-[#F3F2FA] hover:bg-[#2B2F47] border border-[#303348]',
  ghost:
    'bg-transparent text-[#A3A6BC] hover:text-[#F3F2FA] hover:bg-[#222538]/75 border border-transparent',
  danger:
    'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 border border-rose-500/35',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-9 px-4 text-sm rounded-lg',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9B7CFF]/80 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
