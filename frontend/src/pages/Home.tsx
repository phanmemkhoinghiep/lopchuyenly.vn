import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PILLARS, SCHEDULE, TIMELINE } from '@/content';
import { tokens } from '@/styles/tokens';
import { AtomLogo, CheckCircle } from '../components/shared/Icons';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';
import TornEdge from '../components/shared/TornEdge';

export default function Home() {
  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-red/5 to-paper" />
        <div className="mx-auto max-w-6xl text-center relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <AtomLogo size={80} className="mx-auto mb-6" />
            <h1 className="font-brush text-navy text-5xl sm:text-6xl md:text-7xl mb-4">
              {tokens.event.className}
            </h1>
            <p className="font-handwriting text-navy/80 text-2xl sm:text-3xl mb-6">
              30 Năm Ký Ức Ùa Về
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-lg font-serif text-navy mb-8">
              <span>Ngày gặp mặt:</span>
              <span className="font-bold text-red">10.10.2026 • 16:00</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/thu-moi">
                <button type="button" className="inline-flex items-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors" style={{ boxShadow: tokens.shadow.paper }}>
                  <CheckCircle className="w-5 h-5" />
                  Xác nhận tham dự
                </button>
              </Link>
              <Link to="/chuong-trinh">
                <button type="button" className="inline-flex items-center gap-2 px-6 py-3 bg-paper text-navy font-serif font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors" style={{ boxShadow: tokens.shadow.paper }}>
                  Xem chương trình
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3 Pillars */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="font-brush text-navy text-4xl mb-4">3 Trụ Cột Chủ Đề</h2>
            <p className="font-handwriting text-ink-muted text-xl">30 năm, 3 giai đoạn, 1 tình bạn</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {(PILLARS as any[]).map((pillar: any, i: number) => (
              <motion.div
                key={pillar.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <PaperCard rotate={i % 2 === 0 ? -1 : 1} className="h-full">
                  <MaskingTape />
                  <div className="text-6xl mb-4" style={{ color: pillar.color }}>
                    {pillar.icon}
                  </div>
                  <h3 className="font-serif text-navy text-2xl font-bold mb-2">{pillar.title}</h3>
                  <p className="font-stamp text-red text-sm mb-3 uppercase">{pillar.subtitle}</p>
                  <p className="font-serif text-navy/80 text-sm leading-relaxed">
                    {pillar.description}
                  </p>
                </PaperCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Schedule */}
      <section className="py-20 px-4 bg-paper-dark/30">
        <TornEdge position="top" />
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="font-brush text-navy text-4xl mb-4">Chương Trình Ngày Họp</h2>
            <p className="font-handwriting text-ink-muted text-xl">16:00 – 20:30 • Thứ Bảy, 10.10.2026</p>
          </div>
          <div className="space-y-4">
            {SCHEDULE.map((item, i) => (
              <motion.div
                key={item.time}
                initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                viewport={{ once: true }}
                className="flex items-start gap-4 p-4 bg-paper rounded border border-paper-deep"
                style={{ boxShadow: tokens.shadow.paper }}
              >
                <span className="font-stamp text-navy text-sm bg-paper-dark/50 px-3 py-1 rounded">
                  {item.time}
                </span>
                <div className="flex-1">
                  <h3 className="font-serif text-navy font-bold text-lg mb-1">{item.title}</h3>
                  <p className="font-handwriting text-ink-muted text-base">{item.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <TornEdge position="bottom" />
      </section>

      {/* Timeline */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="font-brush text-navy text-4xl mb-4">Timeline 30 Năm</h2>
            <p className="font-handwriting text-ink-muted text-xl">Từ 1993 đến 2026</p>
          </div>
          <div className="relative">
            <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-paper-deep transform -translate-x-1/2" />
            <div className="space-y-12">
              {TIMELINE.map((item, i) => (
                <motion.div
                  key={item.period}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className={`flex items-center ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
                >
                  <div className="w-1/2 px-8">
                    <PaperCard rotate={i % 2 === 0 ? -2 : 2}>
                      <Stamp>{item.period}</Stamp>
                      <h3 className="font-serif text-navy text-xl font-bold mb-2">{item.title}</h3>
                      <p className="font-handwriting text-ink-muted text-base">{item.description}</p>
                    </PaperCard>
                  </div>
                  <div className="absolute left-1/2 w-6 h-6 bg-navy rounded-full transform -translate-x-1/2 border-4 border-paper" style={{ boxShadow: tokens.shadow.stampInk }} />
                  <div className="w-1/2" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}