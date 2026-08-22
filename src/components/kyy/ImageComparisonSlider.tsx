import { useState, useRef, useEffect } from 'react';

interface ImageComparisonSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  locked?: boolean;
  hover?: boolean;
  value?: number;
}

export default function ImageComparisonSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Trước',
  afterLabel = 'Sau',
  locked = false,
  hover = false,
  value,
}: ImageComparisonSliderProps) {
  const [position, setPosition] = useState<number>(value ?? 50);
  const [hovering, setHovering] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const handleBarRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const rafId = useRef<number | null>(null);
  const posRef = useRef<number>(value ?? 50);
  const dirRef = useRef<1 | -1>(1);

  // Sync external value → internal state
  useEffect(() => {
    if (value !== undefined) {
      setPosition(value);
      posRef.current = value;
      applyPosition(value);
    }
  }, [value]);

  // Update overlay + handle bar style trực tiếp qua DOM, tránh re-render mỗi frame
  const applyPosition = (p: number) => {
    if (overlayRef.current) overlayRef.current.style.width = `${p}%`;
    if (handleBarRef.current) handleBarRef.current.style.left = `${p}%`;
  };

  // Auto-slide on hover: animate qua DOM trực tiếp, không qua React state → mượt
  useEffect(() => {
    if (!hover || !hovering || locked) return;
    let last = performance.now();
    const SPEED = 35; // %/sec (default)
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let next = posRef.current + dirRef.current * SPEED * dt;
      if (next >= 100) {
        next = 100;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }
      posRef.current = next;
      applyPosition(next);
      rafId.current = requestAnimationFrame(tick);
    };
    rafId.current = requestAnimationFrame(tick);
    return () => {
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, [hover, hovering, locked]);

  // Drag handler: cập nhật DOM trực tiếp trong handler, setState chỉ khi kết thúc
  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current || locked || !containerRef.current) return;
      e.preventDefault();
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const x = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(0, Math.min(100, x));
      posRef.current = clamped;
      applyPosition(clamped);
    };
    const handleUp = () => {
      if (dragging.current) {
        dragging.current = false;
        setPosition(posRef.current); // sync React state khi thả tay
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: false });
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: false });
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
      className="relative w-full overflow-hidden bg-navy/5 select-none slider-with-animated-handle"
      style={{ aspectRatio: '16 / 10', cursor: locked ? 'default' : 'ew-resize' }}
      onMouseDown={() => { if (!locked) dragging.current = true; }}
      onTouchStart={() => { if (!locked) dragging.current = true; }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <img src={beforeSrc} alt={beforeLabel} className="absolute inset-0 w-full h-full object-cover" />
      <div
        ref={overlayRef}
        className="absolute top-0 bottom-0 left-0 overflow-hidden"
        style={{ width: `${position}%` }}
      >
        <img src={afterSrc} alt={afterLabel} className="absolute inset-0 h-full object-cover" style={{ width: containerRef.current?.offsetWidth || '100%' }} />
      </div>
      {/* Handle — vertical bar + animated SVG (CSS hover scale 1.2) */}
      <div
        ref={handleBarRef}
        className="absolute top-0 bottom-0 w-1 bg-paper shadow-lg pointer-events-none"
        style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
      >
        <svg
          className="custom-animated-handle absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          xmlns="http://www.w3.org/2000/svg"
          width="60"
          height="60"
          viewBox="-8 -3 16 6"
        >
          <circle cx="0" cy="0" r="3.5" fill="#fff" stroke="#1e2a5e" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          <path stroke="#1e2a5e" d="M -3.5 -1.5 L -5.5 0 L -3.5 1.5 M -3.5 -1.5 L -3.5 1.5 M 3.5 -1.5 L 5.5 0 L 3.5 1.5 M 3.5 -1.5 L 3.5 1.5" strokeWidth="0.4" fill="#1e2a5e" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <span className="absolute top-3 left-3 px-2 py-1 bg-paper/90 text-navy font-stamp text-xs uppercase tracking-wider rounded">
        {afterLabel}
      </span>
      <span className="absolute top-3 right-3 px-2 py-1 bg-paper/90 text-navy font-stamp text-xs uppercase tracking-wider rounded">
        {beforeLabel}
      </span>
      <style>{`
        .custom-animated-handle {
          transition: transform 0.2s ease;
          transform-origin: center;
        }
        .slider-with-animated-handle:hover .custom-animated-handle {
          transform: translate(-50%, -50%) scale(1.4);
        }
      `}</style>
    </div>
  );
}