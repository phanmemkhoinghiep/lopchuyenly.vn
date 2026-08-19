import type { CSSProperties } from 'react';

interface MaskingTapeProps {
  width?: number;
  height?: number;
  top?: number;
  left?: number | string;
  rotate?: number;
  color?: string;
}

export default function MaskingTape({ width = 90, height = 22, top = -10, left = '50%', rotate = -2, color = 'rgba(255, 235, 170, 0.7)' }: MaskingTapeProps) {
  const style: CSSProperties = {
    position: 'absolute',
    width,
    height,
    top,
    left,
    transform: `translateX(-50%) rotate(${rotate}deg)`,
    background: color,
    borderLeft: '1px dashed rgba(156, 139, 111, 0.3)',
    borderRight: '1px dashed rgba(156, 139, 111, 0.3)',
    boxShadow: '0 2px 6px rgba(107, 91, 71, 0.15)',
    pointerEvents: 'none',
  };
  return <span aria-hidden style={style} className="masking-tape" />;
}