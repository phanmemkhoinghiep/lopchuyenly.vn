import { SCHEDULE, PILLARS } from '@/content';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import TornEdge from '../components/shared/TornEdge';

export default function ChuongTrinh() {
  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="font-brush text-navy text-5xl mb-4">Chương Trình</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-6">Ngày họp lớp 30 năm</p>
          <div className="flex items-center justify-center gap-3 text-lg font-serif text-navy">
            <span className="font-bold text-red">10.10.2026 • 16:00 – 20:30</span>
          </div>
        </div>

        {/* 3 Pillars */}
        <section className="mb-16">
          <div className="text-center mb-8">
            <h2 className="font-serif text-navy text-3xl font-bold mb-3">3 Trụ Cột Chủ Đề</h2>
            <p className="font-handwriting text-ink-muted text-xl">Chúng ta cùng trải qua</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(PILLARS as any[]).map((pillar: any, i: number) => (
              <PaperCard key={pillar.id} rotate={i % 2 === 0 ? -1 : 1} className="text-center">
                <MaskingTape />
                <div className="text-5xl mb-4" style={{ color: pillar.color }}>{pillar.icon}</div>
                <h3 className="font-serif text-navy text-xl font-bold mb-2">{pillar.title}</h3>
                <p className="font-stamp text-red text-xs mb-2 uppercase">{pillar.subtitle}</p>
                <p className="font-handwriting text-ink-muted text-base">{pillar.description}</p>
              </PaperCard>
            ))}
          </div>
        </section>

        {/* Schedule */}
        <section>
          <TornEdge position="top" />
          <div className="bg-paper-dark/30 py-8 px-4">
            <div className="mx-auto max-w-3xl">
              <div className="text-center mb-8">
                <h2 className="font-serif text-navy text-3xl font-bold mb-3">Chi tiết lịch trình</h2>
                <p className="font-handwriting text-ink-muted text-xl">16:00 – 20:30</p>
              </div>
              <div className="space-y-3">
                {(SCHEDULE as any[]).map((item: any, i: number) => (
                  <PaperCard key={item.time} rotate={i % 2 === 0 ? -0.5 : 0.5}>
                    <div className="flex items-start gap-4">
                      <span className="font-stamp text-navy text-sm bg-paper-dark/50 px-3 py-1 rounded shrink-0">
                        {item.time}
                      </span>
                      <div className="flex-1">
                        <h3 className="font-serif text-navy font-bold text-lg mb-1">{item.title}</h3>
                        <p className="font-handwriting text-ink-muted text-base">{item.description}</p>
                      </div>
                    </div>
                  </PaperCard>
                ))}
              </div>
            </div>
          </div>
          <TornEdge position="bottom" />
        </section>
      </div>
    </div>
  );
}