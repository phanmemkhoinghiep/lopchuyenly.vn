import { NAMES } from '@/content/roster';
import { tokens } from '@/styles/tokens';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';

export default function ThongTinLop() {
  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="font-brush text-navy text-5xl mb-4">Hệ Quy Chiếu</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-6">44 thành viên — 1 tập thể</p>
          <p className="font-serif text-ink-muted text-sm">
            THPT Lê Quý Đôn — Hà Đông — Hà Nội • Niên khóa 1993–1996
          </p>
        </div>

        <PaperCard rotate={-1}>
          <MaskingTape />
          <Stamp>44 thành viên</Stamp>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
            {NAMES.map((m, i) => (
              <div
                key={m.id}
                className="px-3 py-2 bg-paper-dark/40 border border-paper-deep/50 rounded text-sm font-serif text-navy"
                style={{ boxShadow: tokens.shadow.paper }}
              >
                <span className="font-stamp text-red text-xs mr-2">{i + 1}.</span>
                {m.name}
                {m.role === 'admin' && <span className="ml-2 text-xs text-red">★</span>}
              </div>
            ))}
          </div>
        </PaperCard>

        <div className="text-center mt-8">
          <p className="font-handwriting text-ink-muted text-lg">
            Còn thiếu tên? Liên hệ lớp trưởng Cao Thế Anh.
          </p>
        </div>
      </div>
    </div>
  );
}