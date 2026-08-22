import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { tokens } from '@/styles/tokens';

export default function AnniversaryPopup({ onClose }: { onClose: () => void }) {
  const [closed, setClosed] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    const targetDate = new Date(tokens.event.date).getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      if (distance < 0) { clearInterval(interval); return; }
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleClose = () => {
    setClosed(true);
    setTimeout(onClose, 300);
  };

  const handleDetail = () => {
    setClosed(true);
    setTimeout(() => { onClose(); navigate('/su-kien'); }, 300);
  };

  const Box = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center">
      <div className="w-14 h-14 bg-paper-dark/60 border border-paper-deep rounded flex items-center justify-center">
        <span className="font-serif text-navy font-bold text-2xl">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="font-stamp text-ink-muted text-[10px] uppercase mt-1">{label}</span>
    </div>
  );

  return (
    <AnimatePresence>
      {!closed && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-navy/60 z-50 backdrop-blur-sm"
            onClick={handleClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="relative max-w-lg w-full bg-paper rounded-lg shadow-2xl border-4 border-paper-deep">
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-paper-deep/30 rounded-full hover:bg-paper-deep/50 transition-colors z-10"
                aria-label="Đóng"
              >
                <X className="w-5 h-5 text-navy" />
              </button>

              <div className="px-6 pt-8 pb-6 text-center">
                {/* Line 1: SỰ KIỆN NÓNG */}
                <p className="font-stamp text-red text-sm uppercase tracking-[0.3em] mb-2">
                  // Sự kiện nóng
                </p>

                {/* Line 2: 30 NĂM CÙNG HÒA CA - same font as Ký Ức (Pacifico) */}
                <h2 className="font-handwriting italic text-navy text-4xl sm:text-5xl mb-4">
                  30 năm… Cùng hòa ca 1 lần nữa
                </h2>

                {/* Countdown */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-red" />
                  <div className="flex items-center gap-1.5">
                    <Box value={timeLeft.days} label="Ngày" />
                    <span className="text-navy font-bold">:</span>
                    <Box value={timeLeft.hours} label="Giờ" />
                    <span className="text-navy font-bold">:</span>
                    <Box value={timeLeft.minutes} label="Phút" />
                    <span className="text-navy font-bold">:</span>
                    <Box value={timeLeft.seconds} label="Giây" />
                  </div>
                </div>

                {/* Time frame */}
                <div className="my-4 p-4 bg-paper-dark/30 rounded border border-paper-deep">
                  <p className="font-serif text-navy font-bold text-lg">
                    Ngày gặp mặt: <span className="text-red">10.10.2026</span>
                  </p>
                  <p className="font-serif text-navy font-bold text-lg">
                    Thời gian: <span className="text-red">16:00 - 20:30</span>
                  </p>
                  <p className="font-stamp text-red text-sm mt-2 uppercase">
                    Thứ Bảy, 10 Tháng 10, 2026
                  </p>
                </div>

                {/* Quote */}
                <p className="font-handwriting text-ink-muted text-base italic mb-6">
                  "30 năm, chúng tôi vẫn hòa ca 1 bài hát về tình bạn!"
                </p>

                {/* Button */}
                <button
                  type="button"
                  onClick={handleDetail}
                  className="inline-flex items-center justify-center px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
                  style={{ boxShadow: tokens.shadow.paper }}
                >
                  Chi tiết
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}