import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-xl border border-[#303348] bg-[#1B1D2C] ${className}`}>
      {children}
    </div>
  );
}
