import { AtomLogo } from '../shared/Icons';
import { tokens } from '@/styles/tokens';

export default function Footer() {
  return (
    <footer className="relative mt-16 bg-paper-dark border-t border-paper-deep">
      <div className="absolute left-0 right-0 -top-2 h-3 overflow-hidden">
        <div
          className="h-full w-full"
          style={{
            background: 'repeating-linear-gradient(90deg, rgba(255, 235, 170, 0.6) 0 40px, rgba(255, 220, 140, 0.5) 40px 80px)',
            mixBlendMode: 'multiply',
          }}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 gap-6 sm:gap-8 text-center">
        {/* Zalo */}
        <div className="max-w-md mx-auto">
          <h3 className="font-serif text-navy text-lg font-bold mb-3">Kết nối lớp</h3>
          <div className="flex flex-row items-start justify-center gap-5">
            <a
              href="https://zalo.me/g/wknico915"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-2"
              aria-label="Nhóm Zalo lớp Chuyên Lý"
            >
              <span className="flex items-center gap-2 font-sans text-sm text-navy group-hover:text-red transition-colors">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-navy group-hover:text-red transition-colors">
                  <path d="M3 8 L21 4 L19 16 L8 20 L7 14 L3 12 Z" />
                  <path d="M7 14 L12 11 L15 13" />
                </svg>
                Nhóm Zalo
              </span>
              <img
                src="/qr/zalo.png"
                alt="QR code nhóm Zalo lớp Chuyên Lý"
                width={96}
                height={96}
                loading="lazy"
                className="rounded border border-paper-deep bg-paper p-1"
                style={{ boxShadow: tokens.shadow.paper }}
              />
            </a>
            <a
              href="https://www.facebook.com/groups/292405477545833"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-2"
              aria-label="Facebook lớp Chuyên Lý"
            >
              <span className="flex items-center gap-2 font-sans text-sm text-navy group-hover:text-red transition-colors">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-navy group-hover:text-red transition-colors">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M14 21 L14 13 L16 13 L16.5 9 L14 9 L14 7.5 C14 6.5 14.5 6 15.5 6 L17 6 L17 3 L14.5 3 C12.5 3 11 4.5 11 6.5 L11 9 L9 9 L9 13 L11 13 L11 21" />
                </svg>
                Facebook
              </span>
              <img
                src="/qr/facebook.png"
                alt="QR code nhóm Facebook lớp Chuyên Lý"
                width={96}
                height={96}
                loading="lazy"
                className="rounded border border-paper-deep bg-paper p-1"
                style={{ boxShadow: tokens.shadow.paper }}
              />
            </a>
          </div>
        </div>
      </div>

      {/* Logo footer */}
      <div className="border-t border-paper-deep/60">
        <div className="mx-auto max-w-7xl px-4 py-6 flex flex-col items-center gap-3">
          <AtomLogo size={40} />
          <p className="font-serif text-navy text-lg sm:text-xl font-bold tracking-wide text-center">
            <span className="text-red">Chuyên lý</span> 93-96
          </p>
          <p className="font-serif text-navy text-base sm:text-lg font-bold tracking-wide text-center">
            THPT Lê Quý Đôn - Hà Đông - Hà Nội
          </p>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-paper-deep/60">
        <p className="text-center font-sans text-xs text-ink-muted py-4 px-4 leading-relaxed">
          © 2026 Tập thể Chuyên Lý 93-96 · <span className="font-handwriting text-base">Được xây dựng và vận hành bởi toàn bộ các bạn trong lớp</span>
        </p>
        <p className="text-center font-sans text-xs text-ink-muted pb-4 px-4 leading-relaxed">
          Mọi kỷ vật, ảnh tư liệu thuộc bản quyền tập thể lớp.
        </p>
      </div>
    </footer>
  );
}