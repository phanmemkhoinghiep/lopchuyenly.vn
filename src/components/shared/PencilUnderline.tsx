import type { ReactNode } from 'react';

interface PencilUnderlineProps {
  children: ReactNode;
  color?: string;
}

export default function PencilUnderline({ children, color = '#A93226' }: PencilUnderlineProps) {
  return (
    <span className="relative inline-block">
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden
        className="absolute left-0 right-0 bottom-0 h-[8px] pointer-events-none"
        style={{
          background: color,
          opacity: 0.4,
          clipPath: 'polygon(0 60%, 2% 50%, 5% 65%, 10% 55%, 15% 70%, 20% 50%, 25% 65%, 30% 55%, 35% 70%, 40% 50%, 45% 65%, 50% 55%, 55% 70%, 60% 50%, 65% 65%, 70% 55%, 75% 70%, 80% 50%, 85% 65%, 90% 55%, 95% 70%, 100% 60%, 100% 100%, 0 100%)',
        }}
      />
    </span>
  );
}