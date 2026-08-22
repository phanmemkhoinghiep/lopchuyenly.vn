import { tokens } from '@/styles/tokens';

interface LoginRequiredPopupProps {
  onClose: () => void;
  onSignIn: () => Promise<void>;
  message?: string;
}

export default function LoginRequiredPopup({
  onClose,
  onSignIn,
  message = 'Vui lòng đăng nhập để tiếp tục.',
}: LoginRequiredPopupProps) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-paper max-w-md w-full p-8 text-center"
        style={{ boxShadow: tokens.shadow.paperHover, border: '1px solid rgba(217, 195, 154, 0.7)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-paper hover:bg-paper-dark text-navy"
        >
          ✕
        </button>
        <div className="text-5xl mb-4">🔐</div>
        <h2 className="font-serif text-red text-2xl font-bold mb-3">Cần đăng nhập</h2>
        <p className="font-serif text-navy/80 text-sm mb-6">{message}</p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSignIn().then(onClose)}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
            style={{ boxShadow: tokens.shadow.paper }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M21 12.2c0-.7-.06-1.3-.18-1.9H12v3.6h5.1c-.22 1.18-.9 2.18-1.92 2.85v2.36h3.1c1.82-1.68 2.86-4.15 2.86-7.06z" fill="#4285F4" />
              <path d="M12 21c2.6 0 4.78-.86 6.37-2.34l-3.1-2.4c-.86.58-1.96.92-3.27.92-2.5 0-4.62-1.7-5.38-3.98H3.4v2.5C4.98 18.7 8.27 21 12 21z" fill="#34A853" />
              <path d="M6.62 13.2A6 6 0 016.27 12c0-.42.07-.83.2-1.2V8.3H3.4A9 9 0 003 12c0 1.45.35 2.82.97 4.04l2.65-2.84z" fill="#FBBC04" />
              <path d="M12 6.5c1.42 0 2.7.5 3.7 1.46l2.78-2.78C16.78 3.62 14.6 2.7 12 2.7 8.27 2.7 4.98 5 3.4 8.3l3.22 2.5C7.38 8.16 9.5 6.5 12 6.5z" fill="#EA4335" />
            </svg>
            Đăng nhập với Google
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full px-6 py-3 bg-paper text-navy font-serif font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
