import type { ReactNode, CSSProperties } from 'react';
import { tokens } from '@/styles/tokens';

interface PaperCardProps {
  children: ReactNode;
  rotate?: number;
  tape?: boolean;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

export default function PaperCard({ children, rotate = 0, tape = false, className = '', style, onClick }: PaperCardProps) {
  return (
    <div
      onClick={onClick}
      className={`relative bg-paper p-6 sm:p-10 ${className}`}
      style={{
        boxShadow: tokens.shadow.paper,
        border: '1px solid rgba(217, 195, 154, 0.6)',
        transform: `rotate(${rotate}deg)`,
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
    >
      {tape && (
        <span
          aria-hidden
          className="masking-tape"
          style={{ width: 90, height: 22, top: -10, left: '50%', transform: 'translateX(-50%) rotate(-2deg)' }}
        />
      )}
      {children}
    </div>
  );
}