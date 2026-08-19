import type { CSSProperties } from 'react';

interface TornEdgeProps {
  position: 'top' | 'bottom';
  color?: string;
  bgColor?: string;
}

export default function TornEdge({ position, bgColor = '#EBDAB9' }: TornEdgeProps) {
  const isTop = position === 'top';
  const style: CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    [isTop ? 'top' : 'bottom']: '-2px',
    height: '16px',
    background: bgColor,
    clipPath: isTop
      ? 'polygon(0 100%, 2% 60%, 4% 90%, 7% 50%, 10% 80%, 13% 40%, 16% 90%, 19% 50%, 22% 80%, 25% 40%, 28% 90%, 31% 50%, 34% 80%, 37% 40%, 40% 90%, 43% 50%, 46% 80%, 49% 40%, 52% 90%, 55% 50%, 58% 80%, 61% 40%, 64% 90%, 67% 50%, 70% 80%, 73% 40%, 76% 90%, 79% 50%, 82% 80%, 85% 40%, 88% 90%, 91% 50%, 94% 80%, 97% 40%, 100% 90%, 100% 0, 0 0)'
      : 'polygon(0 0, 100% 0, 100% 90%, 97% 60%, 94% 90%, 91% 50%, 88% 80%, 85% 60%, 82% 90%, 79% 50%, 76% 80%, 73% 60%, 70% 90%, 67% 50%, 64% 80%, 61% 60%, 58% 90%, 55% 50%, 52% 80%, 49% 60%, 46% 90%, 43% 50%, 40% 80%, 37% 60%, 34% 90%, 31% 50%, 28% 80%, 25% 60%, 22% 90%, 19% 50%, 16% 80%, 13% 60%, 10% 90%, 7% 50%, 4% 80%, 2% 60%, 0 90%)',
  };
  return <div aria-hidden style={style} />;
}