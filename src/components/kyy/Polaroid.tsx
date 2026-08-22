import type { CSSProperties } from 'react';
import { tokens } from '@/styles/tokens';

interface PolaroidProps {
  src: string;
  caption?: string;
  rotate?: number;
  onClick?: () => void;
}

export default function Polaroid({ src, caption, rotate = 0, onClick }: PolaroidProps) {
  const style: CSSProperties = {
    transform: `rotate(${rotate}deg)`,
    boxShadow: tokens.shadow.paper,
    cursor: onClick ? 'pointer' : 'default',
  };
  return (
    <div
      className="bg-paper p-3 inline-block transition-transform hover:scale-[1.02]"
      style={style}
      onClick={onClick}
    >
      <img
        src={src}
        alt={caption || 'Ảnh kỷ niệm'}
        loading="lazy"
        className="block w-full h-auto"
        style={{ aspectRatio: '4 / 3', objectFit: 'cover' }}
      />
      {caption && (
        <p className="font-handwriting text-navy text-center text-sm mt-2 px-2 pb-1" style={{ minHeight: 32 }}>
          {caption}
        </p>
      )}
    </div>
  );
}