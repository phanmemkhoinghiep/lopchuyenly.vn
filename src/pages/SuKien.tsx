import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock } from 'lucide-react';
import { SCHEDULE } from '@/content';
import { tokens } from '@/styles/tokens';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { NAMES } from '@/content/roster';
import LogoChuyenLy from '../components/shared/LogoChuyenLy';

export default function SuKien() {
  const [showLetter, setShowLetter] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="font-serif font-bold text-navy text-5xl mb-4">Sự Kiện</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-6">30 năm gặp lại và cùng hòa ca 1 lần nữa</p>
          <div className="flex items-center justify-center gap-3 text-lg font-sans font-bold text-red">
            <Clock className="w-5 h-5" />
            <span>10.10.2026 • 16:00 – 20:30</span>
          </div>
        </div>

        {/* Envelope + Register column */}
        <section className="mb-16">
          <div className="mx-auto max-w-3xl">
            {/* Big envelope */}
            <div className="flex justify-center mb-8">
              <EnvelopeCard onOpen={() => setShowLetter(true)} />
            </div>

            {/* Smaller register form below */}
            <div className="flex justify-center">
              <RegisterInlineCard onOpen={() => setShowRegister(true)} />
            </div>
          </div>
        </section>

        {/* Schedule - vintage menu style, vertical single-column */}
        <section className="relative">
          <div className="mx-auto max-w-3xl px-4 py-10">
            <div
              className="relative p-6 sm:p-10 rounded-md overflow-hidden"
              style={{
                background:
                  'linear-gradient(135deg, #F0E0C4 0%, #E8D2A6 60%, #D9BE85 100%)',
                boxShadow: '0 10px 30px rgba(107, 91, 71, 0.25), inset 0 0 40px rgba(156, 120, 70, 0.18)',
                border: '1px solid rgba(156, 120, 70, 0.5)',
              }}
            >
              {/* kraft paper noise */}
              <div
                aria-hidden
                className="absolute inset-0 opacity-25 mix-blend-multiply pointer-events-none"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.35 0 0 0 0 0.22 0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
                }}
              />

              {/* Title */}
              <div className="relative z-10 text-center mb-6">
                <h2 className="font-handwriting italic text-navy text-4xl sm:text-5xl leading-none mb-1">
                  Chuyên Lý 93-96
                </h2>
                <h3 className="font-serif font-bold text-navy text-2xl sm:text-3xl tracking-[0.25em] mb-2">
                  CHƯƠNG TRÌNH
                </h3>
                <div className="flex items-center justify-center gap-2">
                  <span className="block w-12 h-px bg-navy/70" />
                  <span className="font-serif text-navy text-sm">★</span>
                  <span className="block w-12 h-px bg-navy/70" />
                </div>
              </div>

              {/* single-column vertical menu */}
              <div className="relative z-10 space-y-3 max-w-2xl mx-auto">
                {SCHEDULE.map((item) => (
                  <div key={item.time} className="text-center">
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="font-sans font-bold text-navy text-base sm:text-lg uppercase tracking-wider">
                        {item.title}
                      </span>
                      <span
                        className="font-sans text-navy/70 text-sm"
                        style={{ letterSpacing: '0.1em' }}
                      >
                        ..........
                      </span>
                      <span className="font-sans font-bold text-navy text-base sm:text-lg whitespace-nowrap">
                        {item.time}
                      </span>
                    </div>
                    <p className="font-handwriting italic text-navy/80 text-base sm:text-lg">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="relative z-10 text-center mt-8">
                <span
                  className="inline-block font-serif font-bold text-paper px-5 py-1.5 tracking-[0.25em] text-sm sm:text-base"
                  style={{
                    background: '#3B2412',
                    boxShadow: 'inset 0 0 0 2px #2A1808, 0 2px 4px rgba(0,0,0,0.4)',
                  }}
                >
                  Thời gian: 16:00 – 20:30 · 10.10.2026
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Letter popup */}
        <AnimatePresence>
          {showLetter && <LetterPopup onClose={() => setShowLetter(false)} />}
        </AnimatePresence>

        {/* Register popup */}
        <AnimatePresence>
          {showRegister && <RegisterPopup onClose={() => setShowRegister(false)} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function LetterPopup({ onClose }: { onClose: () => void }) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.7, rotate: -2, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.7, rotate: 2, opacity: 0 }}
          transition={{ type: 'spring', damping: 18, stiffness: 90, mass: 1 }}
          onClick={(e) => e.stopPropagation()}
          className="relative bg-paper max-w-lg w-full max-h-[88vh] overflow-auto"
          style={{ boxShadow: tokens.shadow.paperHover, border: '1px solid rgba(217, 195, 154, 0.7)' }}
        >
          <span aria-hidden className="masking-tape" style={{ width: 110, height: 26, top: -10, left: -16, transform: 'rotate(-4deg)' }} />
          <span aria-hidden className="masking-tape" style={{ width: 110, height: 26, top: -10, right: -16, transform: 'rotate(3deg)' }} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư mời"
            className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full bg-paper hover:bg-paper-dark text-navy text-lg leading-none z-10"
          >
            <X className="w-5 h-5 mx-auto" />
          </button>
          <div className="p-7 sm:p-10">
            <div className="text-center mb-5">
              <h2 className="font-sans font-bold text-red text-3xl sm:text-4xl tracking-[0.2em] sm:tracking-[0.3em] mb-2">
                THƯ MỜI
              </h2>
              <p className="font-sans text-navy/80 text-sm sm:text-base">
                Gặp mặt Chuyên Lý 93-96 · 10.10.2026
              </p>
            </div>
            <div className="my-5 h-px" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #9C8B6F 0 6px, transparent 6px 12px)' }} />
            <div className="font-sans text-navy/90 text-[15px] sm:text-base leading-relaxed space-y-3">
              <p className="font-bold text-navy">
                Kính gửi: Các bạn lớp Chuyên Lý 93-96<br />
                THPT Lê Quý Đôn – Hà Đông – Hà Nội
              </p>

              <p>
                Năm 1993, chúng ta cùng bước vào lớp Chuyên Lý với cùng một niềm háo hức — và cùng một bảng cộng hưởng chung: <em>Vật lý, Âm nhạc, Tình bạn</em>. Ba "đại lượng" ấy theo ta suốt ba năm cấp 3, vang lên trong từng giờ ra chơi, trong từng trang vở, trong những buổi học thêm chiều thứ Bảy, và cả trong những lần trốn học đi mua trà đá.
              </p>

              <p>
                Vật lý cho ta ngôn ngữ để nhìn thế giới. Âm nhạc cho ta tiếng nói để chạm vào nhau. Còn tình bạn — chính là <em>trọng lực</em> giữ chân ta lại, bên nhau, khi mọi thứ khác đều có thể trôi đi.
              </p>

              <p>
                Rồi 1996 đến. Mỗi người một phương trời. Có bạn lên đường đi về một nơi xa xôi, có bạn ở lại quanh Hà Nội, ai cũng có những mối quan tâm, nhiệm vụ riêng. Nhưng giữa muôn vàn quỹ đạo, đã bao lần ta vô tình gặp nhau — ở một quán cà phê, ở một đám cưới, ở một lần tình cờ trên phố — và lần nào cũng nhận ra: trọng lực tình bạn này không hề giảm.
              </p>

              <p>
                Có lần ta hòa ca cùng nhau lúc 2 giờ sáng trên sân trường cũ. Có lần ta hát vang một khúc quen trong đám cưới của một bạn trong lớp. Có lần chỉ cần một tin nhắn: "Ê, có nhớ hồi đó không?" — và cả một dàn đồng ca tự tìm về với nhau.
              </p>

              <p>
                <em>"Gia tốc ký ức — Trọng lực tình bạn — Tần số vĩnh cửu."</em> Ba câu này không phải khẩu hiệu — nó là phương trình đã giữ ta liên kết suốt 30 năm. Ký ức thì cứ tăng tốc. Tình bạn thì cứ hút ta về. Còn những giai điệu ta cùng hát ngày ấy — vẫn còn vang, mãi mãi.
              </p>

              <p>
                Đã 30 năm. Trọng lực lại một lần nữa hút chúng ta về cùng một điểm — cùng một không gian, cùng một ngày, cùng một giờ. Để rồi ta lại được cất lên những câu hát ấy, lại được cười vang về một thời thanh xuân rực rỡ, lại được nhìn nhau — và nhận ra rằng: <em>dù đi xa đến đâu, ta vẫn cùng một tần số.</em>
              </p>

              <p>
                Nên hãy về nhé. Về để cùng hòa ca một lần nữa. Về để xem ai đã thêm nếp nhăn, ai đã bạc tóc, ai vẫn cười y như ngày xưa. Về để cho con cái ta gặp nhau, để chúng biết rằng bố mẹ chúng từng có một thời như thế. Về để ta lại viết tiếp một trang trong cuốn nhật ký chung — cuốn sách mà 30 năm rồi vẫn chưa viết xong.
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="font-stamp text-[10px] text-ink-muted uppercase tracking-[0.2em]">Địa điểm</p>
                  <p className="font-sans text-navy font-bold">THPT Lê Quý Đôn – Hà Đông – Hà Nội</p>
                </div>
                <div>
                  <p className="font-stamp text-[10px] text-ink-muted uppercase tracking-[0.2em]">Thời gian</p>
                  <p className="font-sans text-navy font-bold">16:00 · Thứ Bảy · 10.10.2026</p>
                </div>
              </div>
              <p className="text-center font-serif text-red text-lg mt-6">
                Mời các bạn đến nhé — về cùng hòa ca một lần nữa!
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

function RegisterPopup({ onClose }: { onClose: () => void }) {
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
      const fd = new FormData(e.currentTarget);
      await api.postForm('/rsvp', fd);
      setSubmitted(true);
    } catch (err: any) {
      alert(err.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {showLoginPopup && <LoginRequiredPopup onClose={() => setShowLoginPopup(false)} onSignIn={signIn} />}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ type: 'spring', damping: 22, stiffness: 240 }}
          onClick={(e) => e.stopPropagation()}
          className="relative bg-paper max-w-lg w-full max-h-[88vh] overflow-auto"
          style={{ boxShadow: tokens.shadow.paperHover, border: '1px solid rgba(217, 195, 154, 0.7)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng form"
            className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full bg-paper hover:bg-paper-dark text-navy z-10"
          >
            <X className="w-5 h-5 mx-auto" />
          </button>
          <div className="p-7 sm:p-10">
            {submitted ? (
              <div className="text-center py-8">
                <div className="text-6xl mb-4">✓</div>
                <h2 className="font-serif font-bold text-navy text-2xl mb-3">Đã xác nhận!</h2>
                <p className="font-handwriting text-ink-muted text-lg">
                  Cảm ơn bạn đã đăng ký. Hẹn gặp bạn ngày 10.10.2026!
                </p>
              </div>
            ) : (
              <>
                <div className="text-center mb-5">
                  <h2 className="font-sans font-bold text-red text-2xl sm:text-3xl tracking-[0.2em] mb-2">
                    ĐĂNG KÝ
                  </h2>
                  <p className="font-sans text-navy/80 text-sm">Xác nhận tham dự sự kiện 30 năm</p>
                </div>
                <div className="my-4 h-px" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #9C8B6F 0 6px, transparent 6px 12px)' }} />
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block font-sans font-bold text-navy text-sm mb-1.5">Tên của bạn</label>
                    <select
                      id="name"
                      name="name"
                      required
                      className="w-full px-3 py-2 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-sans text-navy text-sm"
                    >
                      <option value="">-- Chọn tên của bạn --</option>
                      {NAMES.map((member) => (
                        <option key={member.id} value={member.name}>{member.name}</option>
                      ))}
                    </select>
                  </div>
                  <Field id="phone" label="Số điện thoại" type="tel" required placeholder="09xx xxx xxx" />
                  <div>
                    <label htmlFor="notes" className="block font-sans font-bold text-navy text-sm mb-1.5">Lời nhắn (tùy chọn)</label>
                    <textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      placeholder="Bạn có muốn nhắn gì không?"
                      className="w-full px-3 py-2 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-sans text-navy text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy text-paper font-sans font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                    style={{ boxShadow: tokens.shadow.paper }}
                  >
                    {loading ? 'Đang gửi...' : '✓ Xác nhận tham dự'}
                  </button>
                </form>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="block font-sans font-bold text-navy text-sm mb-1.5">{label}</label>
      <input
        id={id}
        name={id}
        {...props}
        className="w-full px-3 py-2 bg-paper-dark/50 border border-paper-deep rounded focus:outline-none focus:border-navy font-sans text-navy text-sm"
      />
    </div>
  );
}

function LoginRequiredPopup({ onClose, onSignIn }: { onClose: () => void; onSignIn: () => Promise<void> }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', damping: 22, stiffness: 240 }}
        onClick={(e) => e.stopPropagation()}
        className="relative bg-paper max-w-md w-full p-8 text-center"
        style={{ boxShadow: tokens.shadow.paperHover, border: '1px solid rgba(217, 195, 154, 0.7)' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-paper hover:bg-paper-dark text-navy"
        >
          <X className="w-4 h-4 mx-auto" />
        </button>
        <div className="text-5xl mb-4">🔐</div>
        <h2 className="font-sans font-bold text-red text-2xl mb-3">Cần đăng nhập</h2>
        <p className="font-serif text-navy/80 text-sm mb-6">
          Vui lòng đăng nhập để xác nhận tham dự sự kiện.
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSignIn().then(onClose)}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy text-paper font-sans font-bold rounded hover:bg-red transition-colors"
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
            className="w-full px-6 py-3 bg-paper text-navy font-sans font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors"
          >
            Đóng
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Real-envelope card ---------------- */
function AirmailBorder() {
  // 4 thin strips with diagonal red/navy stripes — drawn as separate divs
  // so each edge has consistent stripe direction matching the envelope sides.
  // Stripe colors match classic French airmail: red (#C62828), dark navy (#1E3A8A).
  const stripeBg: React.CSSProperties = {
    backgroundImage:
      'repeating-linear-gradient(45deg, #C62828 0 6px, #F0E0C4 6px 10px, #1E3A8A 10px 16px, #F0E0C4 16px 20px)',
  };
  return (
    <>
      {/* top */}
      <div aria-hidden className="absolute top-0 left-0 right-0 pointer-events-none" style={{ ...stripeBg, height: 14 }} />
      {/* bottom */}
      <div aria-hidden className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{ ...stripeBg, height: 14 }} />
      {/* left */}
      <div aria-hidden className="absolute top-0 bottom-0 left-0 pointer-events-none" style={{ ...stripeBg, width: 14 }} />
      {/* right */}
      <div aria-hidden className="absolute top-0 bottom-0 right-0 pointer-events-none" style={{ ...stripeBg, width: 14 }} />
      {/* Outer thin red border */}
      <div aria-hidden className="absolute inset-0 pointer-events-none rounded-md" style={{ border: '1.5px solid #A93226' }} />
    </>
  );
}

function EnvelopeCard({ onOpen }: { onOpen: () => void }) {

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative w-full max-w-2xl text-left transition-transform hover:-translate-y-1"
      style={{
        transform: 'rotate(-1deg)',
        filter: 'drop-shadow(0 8px 14px rgba(107, 91, 71, 0.25))',
      }}
      aria-label="Mở thư mời"
    >
      {/* Envelope body */}
      <div
        className="relative aspect-[1.6/1] w-full rounded-md"
        style={{
          background:
            'linear-gradient(135deg, #F0E0C4 0%, #E8D2A6 60%, #D9BE85 100%)',
          border: '1px solid rgba(156, 120, 70, 0.4)',
          padding: '14px',
        }}
      >
        {/* Airmail border — thick diagonal red/navy stripes on all 4 edges */}
        <AirmailBorder />

        {/* Inner content frame */}
        <div
          className="absolute inset-[14px] rounded-sm overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, #F4E8D6 0%, #ECDAB8 60%, #DCC59A 100%)',
          }}
        >
          {/* Kraft paper noise overlay */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-30 mix-blend-multiply pointer-events-none"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.35 0 0 0 0 0.22 0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
            }}
          />

          {/* Triangular top flap */}
          <div
            className="absolute top-0 left-0 right-0 h-[42%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(217, 190, 133, 0.95) 0%, rgba(232, 210, 166, 0.85) 100%)',
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              borderBottom: '1px solid rgba(156, 120, 70, 0.25)',
            }}
          />

          {/* Lower diagonal seam */}
          <div
            aria-hidden
            className="absolute bottom-0 left-0 right-0 h-[55%] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, transparent 49.5%, rgba(156, 120, 70, 0.25) 50%, transparent 50.5%)',
            }}
          />

          {/* ===== NGƯỜI GỬI (top-left) ===== */}
          <div className="absolute top-3 left-4 sm:top-5 sm:left-6 z-10 max-w-[55%]">
            <p className="font-stamp text-ink-muted text-[10px] sm:text-xs uppercase tracking-[0.25em] mb-1">
              Từ
            </p>
            <p
              className="font-handwriting italic text-navy text-lg sm:text-xl leading-tight"
              style={{ textAlign: 'left' }}
            >
              Ban liên lạc lớp
              <br />
              Chuyên Lý 93-96
            </p>
          </div>

          {/* ===== Postage stamps (top-right) ===== */}
          <div className="absolute top-3 right-3 sm:top-4 sm:right-5 z-10 flex flex-col items-end gap-2">
            {/* Small rectangle stamp with logo + "BƯU CHÍNH CL 93-96" */}
            <div
              className="relative bg-paper p-1.5 shadow-md"
              style={{ boxShadow: '1px 2px 4px rgba(0,0,0,0.25)' }}
            >
              {/* Perforated edge — radial dots masked to border */}
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at center, rgba(169,50,38,0.55) 0 1.6px, transparent 1.8px)',
                  backgroundSize: '8px 8px',
                  WebkitMask:
                    'linear-gradient(#000, #000) content-box, linear-gradient(#000, #000)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                  padding: '3px',
                }}
              />
              <div
                className="relative bg-paper-dark/40 px-2 py-1.5 flex items-center gap-1.5"
                style={{ border: '1px dashed rgba(122, 36, 25, 0.4)' }}
              >
                <LogoChuyenLy size={28} />
                <div className="flex flex-col leading-none">
                  <span className="font-stamp text-red text-[9px] tracking-wider">
                    BƯU CHÍNH
                  </span>
                  <span className="font-serif text-navy text-[10px] font-bold">
                    CL 93-96
                  </span>
                </div>
              </div>
            </div>

            {/* 30 NĂM rectangular commemorative stamp — perforated edges */}
            <div
              className="relative rotate-[6deg] bg-paper shadow-md"
              style={{
                width: 84,
                height: 96,
                padding: 5,
                boxShadow: '1px 2px 4px rgba(0,0,0,0.25)',
              }}
            >
              {/* Perforated edge — radial dots masked to border */}
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at center, rgba(169,50,38,0.55) 0 1.4px, transparent 1.6px)',
                  backgroundSize: '7px 7px',
                  WebkitMask:
                    'linear-gradient(#000, #000) content-box, linear-gradient(#000, #000)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                  padding: '3px',
                }}
              />
              {/* Stamp face */}
              <div
                className="relative w-full h-full flex flex-col items-center justify-between"
                style={{
                  background: 'rgba(244, 232, 214, 0.92)',
                  border: '1.5px solid #A93226',
                  padding: '4px 4px 5px',
                }}
              >
                <span
                  className="font-stamp text-red text-center"
                  style={{ fontSize: 6, letterSpacing: '0.18em', lineHeight: 1 }}
                >
                  ★ BƯU CHÍNH ★
                </span>
                <span
                  className="font-serif font-bold text-red text-center"
                  style={{
                    fontSize: 20,
                    letterSpacing: '0.05em',
                    lineHeight: 1,
                    textShadow: '0 0 1px rgba(169, 50, 38, 0.4)',
                  }}
                >
                  30
                </span>
                <span
                  className="font-stamp text-red font-bold text-center"
                  style={{ fontSize: 8, letterSpacing: '0.22em', lineHeight: 1 }}
                >
                  NĂM
                </span>
                <span
                  className="font-stamp text-red text-center"
                  style={{ fontSize: 6, letterSpacing: '0.18em', lineHeight: 1 }}
                >
                  93 — 96
                </span>
                <span
                  className="font-serif italic text-red text-center"
                  style={{ fontSize: 6, letterSpacing: '0.05em', lineHeight: 1 }}
                >
                  Kỷ niệm vàng
                </span>
              </div>
            </div>
          </div>

          {/* ===== NGƯỜI NHẬN + Gửi đến... (centered lower) ===== */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 sm:bottom-8 z-10 flex flex-col items-center">
            <p className="font-stamp text-ink-muted text-[10px] sm:text-xs uppercase tracking-[0.25em] mb-1">
              Gửi
            </p>
            <p className="font-handwriting italic text-navy text-xl sm:text-3xl leading-tight text-center">
              Gửi đến các bạn
              <br />
              lớp Chuyên Lý
            </p>
          </div>

          {/* ===== Ban lien lac round stamp (top-left, below FROM) ===== */}
          <div className="absolute top-20 left-4 sm:top-24 sm:left-6 z-10">
            <div
              className="border-2 border-red rounded-full w-24 h-24 sm:w-28 sm:h-28 flex flex-col items-center justify-center -rotate-[12deg]"
              style={{
                borderColor: '#A93226',
                boxShadow: '0 2px 8px rgba(169, 50, 38, 0.3)',
                background: 'rgba(244, 232, 214, 0.7)',
                textShadow: '0 0 1px rgba(169, 50, 38, 0.4)',
              }}
            >
              <span className="font-stamp text-red text-[8px] sm:text-[9px] tracking-[0.2em] leading-none">
                BAN
              </span>
              <span className="font-stamp text-red text-[8px] sm:text-[9px] tracking-[0.2em] leading-none my-0.5">
                LIÊN LẠC
              </span>
              <span className="font-serif text-red text-base sm:text-lg font-bold leading-none my-0.5">
                ★
              </span>
              <span className="font-stamp text-red text-[9px] sm:text-[10px] tracking-wider font-bold leading-none">
                93-96
              </span>
            </div>
          </div>

          {/* Twine wrap (across center) */}
          <div
            aria-hidden
            className="absolute top-1/2 left-0 right-0 -translate-y-1/2 z-20 pointer-events-none"
          >
            <div
              className="relative h-3 mx-3"
              style={{
                background:
                  'linear-gradient(180deg, #B5946A 0%, #8E6F4E 50%, #B5946A 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 0 rgba(0,0,0,0.2)',
                transform: 'rotate(-1.5deg)',
                opacity: 0.92,
              }}
            >
              {/* twine twist highlight */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0 4px, rgba(0,0,0,0.18) 4px 5px, transparent 5px 9px)',
                  opacity: 0.5,
                }}
              />
            </div>
            {/* Knot in the middle */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, #C9A879 0%, #8E6F4E 60%, #5C4530 100%)',
                boxShadow:
                  '0 2px 4px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

/* ---------------- Smaller register card ---------------- */
function RegisterInlineCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative w-full max-w-md bg-paper text-left p-5 sm:p-6 transition-transform hover:-translate-y-1"
      style={{
        boxShadow: tokens.shadow.paper,
        border: '1px solid rgba(217, 195, 154, 0.7)',
        transform: 'rotate(1deg)',
      }}
    >
      <span
        aria-hidden
        className="masking-tape"
        style={{ width: 90, height: 22, top: -8, left: '50%', transform: 'translateX(-50%) rotate(2deg)' }}
      />
      <div className="flex items-start gap-4">
        <div className="text-4xl shrink-0">📋</div>
        <div className="flex-1">
          <h2 className="font-serif font-bold text-navy text-xl mb-1 group-hover:text-red transition-colors">
            Đăng ký tham dự
          </h2>
          <p className="font-handwriting text-ink-muted text-base">
            Xác nhận bạn sẽ đến dự
          </p>
        </div>
      </div>
    </button>
  );
}