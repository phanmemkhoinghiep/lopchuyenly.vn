import { motion } from 'framer-motion';
import { Mail, Phone } from 'lucide-react';
import PaperCard from '../components/shared/PaperCard';
import Stamp from '../components/shared/Stamp';
import MaskingTape from '../components/shared/MaskingTape';

function BanLienLacLogo() {
  return (
    <div
      className="w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center -rotate-[10deg] mx-auto"
      style={{
        border: '3px double #A93226',
        boxShadow: '0 2px 8px rgba(169, 50, 38, 0.3)',
        background: 'rgba(244, 232, 214, 0.85)',
      }}
    >
      <span className="font-stamp text-red text-[9px] sm:text-[10px] tracking-[0.2em] leading-none">
        BAN
      </span>
      <span className="font-stamp text-red text-[9px] sm:text-[10px] tracking-[0.2em] leading-none my-0.5">
        LIÊN LẠC
      </span>
      <span className="font-serif text-red text-base sm:text-lg font-bold leading-none my-0.5">
        ★
      </span>
      <span className="font-stamp text-red text-[10px] sm:text-xs tracking-wider font-bold leading-none">
        93-96
      </span>
    </div>
  );
}

export default function LienHe() {
  const banLienLac = {
    name: 'Ban liên lạc Chuyên Lý 93-96',
    desc: 'Tiếp nhận các thông tin của các bạn cũng như phản hồi các chương trình, hoạt động của lớp.',
    email: 'banlienlac@lopchuyenly.vn',
    phone: '+84 xxx xxx xxx',
  };

  const admin = {
    name: 'Cao Thế Anh',
    role: 'Quản trị Website',
    desc: 'Tiếp nhận các góp ý và phản ánh về Website, các yêu cầu bổ sung thông tin và hình ảnh của cá nhân.',
    email: 'admin@lopchuyenly.vn',
    phone: '+84 xxx xxx xxx',
  };

  return (
    <div className="py-16 px-4">
      <div className="mx-auto max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="font-serif font-bold text-navy text-5xl mb-4">Liên Hệ</h1>
          <p className="font-handwriting text-ink-muted text-xl">Kết nối với chúng tôi</p>
        </div>

        <div className="flex flex-col items-center gap-8">
          {/* Ban liên lạc - big, centered */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="w-full max-w-2xl"
          >
            <PaperCard rotate={-1} className="p-8 sm:p-10">
              <MaskingTape />
              <Stamp>BAN LIÊN LẠC</Stamp>
              <BanLienLacLogo />
              <div className="text-center mt-5 mb-6">
                <h2 className="font-serif text-navy text-2xl font-bold mb-3">
                  {banLienLac.name}
                </h2>
                <p className="font-handwriting text-ink-muted text-lg leading-relaxed">
                  {banLienLac.desc}
                </p>
              </div>

              <div className="space-y-3 max-w-md mx-auto">
                <div className="flex items-center gap-3 p-3 bg-paper-dark/30 rounded">
                  <Mail className="w-5 h-5 text-navy shrink-0" />
                  <span className="font-serif text-navy text-sm break-all">{banLienLac.email}</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-paper-dark/30 rounded">
                  <Phone className="w-5 h-5 text-navy shrink-0" />
                  <span className="font-serif text-navy text-sm">{banLienLac.phone}</span>
                </div>
              </div>
            </PaperCard>
          </motion.div>

          {/* Quản trị Website - smaller, centered below */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="w-full max-w-md"
          >
            <PaperCard rotate={1} className="p-5 sm:p-6">
              <MaskingTape />
              <Stamp>QUẢN TRỊ</Stamp>
              <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto bg-paper-dark/50 rounded-full flex items-center justify-center mb-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-navy rounded-full flex items-center justify-center">
                  <span className="text-paper font-serif text-lg font-bold">CTA</span>
                </div>
              </div>
              <div className="text-center mb-4">
                <h2 className="font-serif text-navy text-lg font-bold">{admin.name}</h2>
                <p className="font-stamp text-red text-xs uppercase mb-2">{admin.role}</p>
                <p className="font-handwriting text-ink-muted text-sm leading-relaxed">
                  {admin.desc}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-paper-dark/30 rounded">
                  <Mail className="w-4 h-4 text-navy shrink-0" />
                  <span className="font-serif text-navy text-xs break-all">{admin.email}</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-paper-dark/30 rounded">
                  <Phone className="w-4 h-4 text-navy shrink-0" />
                  <span className="font-serif text-navy text-xs">{admin.phone}</span>
                </div>
              </div>
            </PaperCard>
          </motion.div>

          {/* Zalo QR */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-center"
          >
            <PaperCard rotate={-0.5} className="inline-block p-5 sm:p-6">
              <p className="font-serif text-navy font-bold mb-3 text-sm">Quét mã Zalo để liên hệ</p>
              <div className="inline-block p-3 bg-white rounded shadow-md">
                <img
                  src="/assets/zalo-qr.png"
                  alt="Zalo QR Code"
                  className="w-40 h-40"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <p className="hidden text-red text-sm mt-2">QR Code Zalo sẽ được cập nhật</p>
              </div>
            </PaperCard>
          </motion.div>
        </div>
      </div>
    </div>
  );
}