import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { NAMES } from '@/content/roster';
import { tokens } from '@/styles/tokens';
import { CheckCircle, StarStamp } from '../components/shared/Icons';

const CheckCircleSize = ({ className }: { className?: string }) => <CheckCircle className={className} />;
const StarStampSize = ({ className }: { className?: string }) => <StarStamp className={className} />;
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';

export default function ThuMoi() {
  const { user, signIn } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!user) {
      setShowLoginPopup(true);
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await api.postForm('/rsvp', formData);
      setSubmitted(true);
    } catch (err: any) {
      alert(err.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="text-center mb-12">
          <h1 className="font-serif font-bold text-navy text-5xl mb-4">Thư Mời</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-6">Hẹn gặp lại các bạn</p>
          <div className="flex items-center justify-center gap-3 text-lg font-serif text-navy mb-4">
            <CheckCircleSize className="w-6 h-6" />
            <span className="font-bold text-red">10.10.2026 • 16:00</span>
          </div>
          <p className="font-serif text-ink-muted text-sm">
            Địa điểm: Sẽ được thông báo qua nhóm Zalo và Facebook.
          </p>
        </div>

        {showLoginPopup && (
          <LoginRequiredPopup onClose={() => setShowLoginPopup(false)} onSignIn={signIn} />
        )}

        {submitted ? (
          <PaperCard rotate={-1} className="text-center py-12">
            <MaskingTape />
            <StarStampSize className="w-12 h-12 text-red mx-auto mb-4" />
            <h2 className="font-serif text-navy text-3xl font-bold mb-4">Đã xác nhận!</h2>
            <p className="font-handwriting text-ink-muted text-xl mb-6">
              Cảm ơn bạn đã xác nhận tham dự.
            </p>
            <p className="font-serif text-navy/80 text-sm">
              Chúng tôi sẽ liên hệ chi tiết địa điểm trước sự kiện.
            </p>
          </PaperCard>
        ) : (
          <PaperCard rotate={2}>
            <MaskingTape />
            <Stamp>✓ xác nhận tham dự</Stamp>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="name" className="block font-serif text-navy font-bold text-sm mb-2">
                  Tên của bạn
                </label>
                <select
                  id="name"
                  name="name"
                  required
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
                >
                  <option value="">-- Chọn tên của bạn --</option>
                  {NAMES.map((member) => (
                    <option key={member.id} value={member.name}>{member.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="phone" className="block font-serif text-navy font-bold text-sm mb-2">
                  Số điện thoại
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
                  placeholder="09xx xxx xxx"
                />
              </div>

              <div>
                <label htmlFor="notes" className="block font-serif text-navy font-bold text-sm mb-2">
                  Lời nhắn (tùy chọn)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
                  placeholder="Bạn có muốn nhắn gì không?"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                style={{ boxShadow: tokens.shadow.paper }}
              >
                {loading ? 'Đang gửi...' : '✓ Xác nhận tham dự'}
              </button>
            </form>
          </PaperCard>
        )}
      </div>
    </div>
  );
}

function LoginRequiredPopup({ onClose, onSignIn }: { onClose: () => void; onSignIn: () => Promise<void> }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm" onClick={onClose}>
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
        <p className="font-serif text-navy/80 text-sm mb-6">
          Vui lòng đăng nhập để xác nhận tham dự sự kiện.
        </p>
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