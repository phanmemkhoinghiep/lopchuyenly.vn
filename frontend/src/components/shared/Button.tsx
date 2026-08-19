import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { tokens } from '@/styles/tokens';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'navy' | 'red' | 'paper' | 'ghost';
  children: ReactNode;
}

export default function Button({ variant = 'navy', children, className = '', ...props }: ButtonProps) {
  const variants: Record<string, string> = {
    navy: 'bg-navy text-paper hover:bg-red',
    red: 'bg-red text-paper hover:bg-red-dark',
    paper: 'bg-paper text-navy hover:bg-paper-dark border border-paper-deep',
    ghost: 'text-navy hover:text-red underline-offset-2 hover:underline',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 px-5 py-3 font-serif font-bold rounded transition-colors ${variants[variant]} ${className}`}
      style={{ boxShadow: tokens.shadow.paper }}
    >
      {children}
    </button>
  );
}