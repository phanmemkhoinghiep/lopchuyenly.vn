import { useState, useRef, useEffect } from 'react';

interface ImageComparisonSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export default function ImageComparisonSlider({ beforeSrc, afterSrc, beforeLabel = 'Trước', afterLabel = 'Sau' }: ImageComparisonSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const x = ((clientX - rect.left) / rect.width) * 100;
      setPosition(Math.max(0, Math.min(100, x)));
    };
    const handleUp = () => { dragging.current = false; };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden bg-navy/5 select-none"
      style={{ aspectRatio: '16 / 10', cursor: 'ew-resize' }}
      onMouseDown={() => { dragging.current = true; }}
      onTouchStart={() => { dragging.current = true; }}
    >
      <img src={beforeSrc} alt={beforeLabel} className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${position}%` }}
      >
        <img src={afterSrc} alt={afterLabel} className="absolute inset-0 h-full object-cover" style={{ width: containerRef.current?.offsetWidth || '100%' }} />
      </div>
      <div
        className="absolute top-0 bottom-0 w-1 bg-paper shadow-lg pointer-events-none"
        style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-paper shadow-lg flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 6 L4 12 L8 18 M16 6 L20 12 L16 18" />
          </svg>
        </div>
      </div>
      <span className="absolute top-3 left-3 px-2 py-1 bg-paper/90 text-navy font-stamp text-xs uppercase tracking-wider rounded">
        {beforeLabel}
      </span>
      <span className="absolute top-3 right-3 px-2 py-1 bg-paper/90 text-navy font-stamp text-xs uppercase tracking-wider rounded">
        {afterLabel}
      </span>
    </div>
  );
}