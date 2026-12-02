import type { ReactNode } from 'react';

type StatusTone = 'neutral' | 'violet' | 'aqua' | 'amber' | 'rose';

interface StatusTagProps {
  children: ReactNode;
  tone?: StatusTone;
  className?: string;
}

const TONE_MAP: Record<StatusTone, string> = {
  neutral: 'text-[#A3A6BC]',
  violet: 'text-[#C4B0FF]',
  aqua: 'text-[#5CE1D1]',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
};

/**
 * Clean unboxed typographic status label (follows zero-pill discipline).
 */
export function StatusTag({ children, tone = 'neutral', className = '' }: StatusTagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
