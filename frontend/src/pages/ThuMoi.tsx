import { useState } from 'react';
import { api } from '@/lib/api';
import { tokens } from '@/styles/tokens';
import { CheckCircle, StarStamp } from '../components/shared/Icons';

const CheckCircleSize = ({ className }: { className?: string }) => <CheckCircle className={className} />;
const StarStampSize = ({ className }: { className?: string }) => <StarStamp className={className} />;
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';

export default function ThuMoi() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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
          <h1 className="font-brush text-navy text-5xl mb-4">Thư Mời</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-6">Hẹn gặp lại 30 năm sau</p>
          <div className="flex items-center justify-center gap-3 text-lg font-serif text-navy mb-4">
            <CheckCircleSize className="w-6 h-6" />
            <span className="font-bold text-red">10.10.2026 • 16:00</span>
          </div>
          <p className="font-serif text-ink-muted text-sm">
            Địa điểm: Sẽ được thông báo qua nhóm Zalo và Facebook.
          </p>
        </div>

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
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
                  placeholder="Họ và tên"
                />
              </div>

              <div>
                <label htmlFor="email" className="block font-serif text-navy font-bold text-sm mb-2">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
                  placeholder="email@example.com"
                />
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
                <label htmlFor="guests" className="block font-serif text-navy font-bold text-sm mb-2">
                  Số người đi cùng (bao gồm bạn)
                </label>
                <input
                  id="guests"
                  name="guests"
                  type="number"
                  min="1"
                  max="5"
                  defaultValue="1"
                  required
                  className="w-full px-4 py-3 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy"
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