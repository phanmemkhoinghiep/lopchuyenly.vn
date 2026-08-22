import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { PILLARS } from '@/content';
import { tokens } from '@/styles/tokens';
import { ArrowDown } from '../components/shared/Icons';
import LogoChuyenLy from '../components/shared/LogoChuyenLy';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import ChatBubble from '../components/ChatBubble';

const POEM_LINES = [
  'Có những thanh âm',
  '... chẳng thể nhòa',
  'Gọi từ năm tháng...',
  'thuở rất xa',
  'Thôi thúc đôi chân',
  '... ta cất bước',
  'Ngày về Chuyên Lý...',
  'rộn tiếng ca',
];

function TypewriterPoem() {
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (lineIdx >= POEM_LINES.length) { setDone(true); return; }
    const line = POEM_LINES[lineIdx];
    if (charIdx < line.length) {
      const t = setTimeout(() => setCharIdx((c) => c + 1), 45);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => { setLineIdx((l) => l + 1); setCharIdx(0); }, 700);
    return () => clearTimeout(t);
  }, [lineIdx, charIdx]);

  return (
    <div className="font-handwriting italic text-navy text-2xl sm:text-3xl md:text-4xl leading-relaxed max-w-3xl mx-auto px-4">
      {POEM_LINES.slice(0, lineIdx).map((line, i) => (
        <motion.p
          key={i}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`my-2 ${i % 2 === 0 ? 'text-left' : 'text-right'}`}
        >
          {line}
        </motion.p>
      ))}
      {lineIdx < POEM_LINES.length && (
        <p className={`my-2 ${lineIdx % 2 === 0 ? 'text-left' : 'text-right'}`}>
          {POEM_LINES[lineIdx].slice(0, charIdx)}
          <span className="inline-block w-[2px] h-[1.2em] bg-navy align-middle animate-pulse ml-0.5" />
        </p>
      )}
      {done && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 0.3 }}
          className="font-stamp not-italic text-red text-sm sm:text-base uppercase tracking-[0.25em] mt-6 text-center"
        >
          — Chuyên Lý 93-96 — Mãi hòa ca —
        </motion.p>
      )}
    </div>
  );
}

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
            <LogoChuyenLy size={96} className="mx-auto mb-6" />
            <h1 className="font-serif font-bold text-navy text-5xl sm:text-6xl md:text-7xl mb-4">
              {tokens.event.className}
            </h1>
            <p className="font-handwriting text-navy/80 text-2xl sm:text-3xl mb-6">
              30 năm… Cùng hòa ca 1 lần nữa
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-lg font-serif text-navy mb-8">
              <span>Ngày gặp mặt:</span>
              <span className="font-bold text-red">10.10.2026 • 16:00</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/su-kien">
                <button type="button" className="inline-flex items-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors" style={{ boxShadow: tokens.shadow.paper }}>
                  Xem Sự Kiện
                </button>
              </Link>
              <Link to="/ky-uc">
                <button type="button" className="inline-flex items-center gap-2 px-6 py-3 bg-paper text-navy font-serif font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors" style={{ boxShadow: tokens.shadow.paper }}>
                  Xem Ký Ức
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Scroll indicator */}
      <div className="text-center py-4">
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <ArrowDown className="w-6 h-6 mx-auto text-ink-muted" />
        </motion.div>
      </div>

      {/* 3 Pillars */}
      <section className="py-16 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="font-serif font-bold text-navy text-4xl mb-4">3 Liên Kết Của Chúng Tôi</h2>
            <p className="font-sans text-ink-muted text-base uppercase tracking-[0.2em]">Vật lý – Âm nhạc – Tình bạn</p>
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
                  <h3 className="font-sans font-bold text-navy text-2xl mb-2">{pillar.title}</h3>
                  <p className="font-sans text-red text-sm mb-3 uppercase tracking-wider">{pillar.subtitle}</p>
                  <p className="font-sans text-navy/80 text-sm leading-relaxed">
                    {pillar.description}
                  </p>
                </PaperCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Poem */}
      <section className="py-20 px-4 bg-paper-dark/30">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-serif font-bold text-navy text-4xl mb-3">Lời Hòa Ca</h2>
          <p className="font-handwriting text-ink-muted text-xl mb-10">Một bài ca nhỏ cho ngày trở về</p>
          <TypewriterPoem />
        </div>
      </section>

      <ChatBubble />
    </div>
  );
}