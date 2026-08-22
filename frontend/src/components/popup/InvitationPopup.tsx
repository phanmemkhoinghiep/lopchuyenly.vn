import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function InvitationPopup({ onClose }: { onClose: () => void }) {
  const [closed, setClosed] = useState(false);

  const handleClose = () => {
    setClosed(true);
    setTimeout(onClose, 300);
  };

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
            transition={{ duration: 0.3, delay: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="relative max-w-lg w-full bg-paper rounded-lg shadow-2xl border-4 border-paper-deep">
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-paper-deep/30 rounded-full hover:bg-paper-deep/50 transition-colors"
                aria-label="Đóng"
              >
                <X className="w-5 h-5 text-navy" />
              </button>

              <div className="p-8 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-red/10 rounded-full mb-6">
                  <Gift className="w-8 h-8 text-red" />
                </div>
                <h2 className="font-serif font-bold text-navy text-4xl mb-4">Thư Mời Tham Dự</h2>
                <p className="font-serif text-navy/80 text-lg mb-6">
                  Mời bạn đến tham dự lễ kỷ niệm 30 năm thành lập lớp
                </p>
                <div className="space-y-3">
                  <Link to="/thu-moi" onClick={handleClose}>
                    <button
                      type="button"
                      className="w-full px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
                      style={{ boxShadow: '2px 3px 0 rgba(51, 51, 51, 0.18)' }}
                    >
                      Xem Thư Mời Chi Tiết
                    </button>
                  </Link>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full px-6 py-3 bg-paper text-navy font-serif font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}