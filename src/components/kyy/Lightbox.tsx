import { useEffect } from 'react';
import type { ReactNode } from 'react';

interface LightboxProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function Lightbox({ open, onClose, children }: LightboxProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-navy/85 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 text-paper hover:text-red transition-colors"
        aria-label="Đóng"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 6 L18 18 M18 6 L6 18" />
        </svg>
      </button>
      <div onClick={(e) => e.stopPropagation()} className="max-w-full max-h-full">
        {children}
      </div>
    </div>
  );
}