import type { ReactNode } from 'react';
import { tokens } from '@/styles/tokens';

interface StampProps {
  children: ReactNode;
  rotate?: number;
}

export default function Stamp({ children, rotate = -8 }: StampProps) {
  return (
    <div
      className="inline-block px-3 py-1.5 border-2 border-red text-red font-stamp uppercase tracking-widest text-sm"
      style={{
        transform: `rotate(${rotate}deg)`,
        boxShadow: tokens.shadow.stampInk,
        background: 'rgba(244, 232, 214, 0.5)',
      }}
    >
      {children}
    </div>
  );
}