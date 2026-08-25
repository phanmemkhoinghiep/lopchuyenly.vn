/**
 * Tin tức — trang tin tức của lớp Chuyên Lý 93-96
 * Danh sách bài viết/tin liên quan đến sự kiện 30 năm, gặp mặt 10.10.2026.
 */

import { motion } from 'framer-motion';
import { tokens } from '@/styles/tokens';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';

export const TIN_TUC_ITEMS = [
  {
    id: 'update-2026-06-15',
    title: 'Danh sách thành viên lớp học',
    excerpt: 'Cập nhật danh sách 30 thành viên lớp Chuyên Lý 93-96 đã xác nhận tham dự gặp mặt.',
    date: '24/06/2026',
    category: 'Cập nhật',
    href: '/tin-tuc/danh-sach-thanh-vien',
  },
  {
    id: 'timeline-2026-05-20',
    title: 'Timeline 30 năm: Kỷ niệm từ A–Z',
    excerpt: 'Timeline chiếc kỷ niệm từ năm 1993 tới hôm nay — những khoảnh khắc không thể quên.',
    date: '20/05/2026',
    category: 'Kỷ niệm',
    href: '/tin-tuc/timeline-30-nam',
  },
  {
    id: 'schedule-2026-04-10',
    title: 'Chương trình gặp mặt 10.10.2026',
    excerpt: 'Chương trình đầy đủ: lễ đón tiếp, âm nhạc, giải trí và bữa tiệc tối.',
    date: '10/04/2026',
    category: 'Sự kiện',
    href: '/su-kien',
  },
];

type TinTucItem = (typeof TIN_TUC_ITEMS)[number];

export default function TinTuc() {
  return (
    <section className="py-20 px-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1 className="font-serif font-bold text-navy text-4xl mb-3">
            Tin Tức
          </h1>
          <p className="font-handwriting text-ink-muted text-lg">
            Cập nhật mới nhất về sự kiện 30 năm Chuyên Lý 93-96
          </p>
        </motion.div>

        {/* Article list */}
        <div className="space-y-6">
          {TIN_TUC_ITEMS.map((item: TinTucItem, i: number) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group bg-paper border border-paper-deep rounded-lg p-6 hover:shadow-lg transition-shadow"
              style={{ boxShadow: tokens.shadow.paper }}
            >
              <div className="flex items-start justify-between mb-3">
                <span className="font-stamp text-[10px] text-red uppercase tracking-wider bg-red/5 border border-red/20 px-2 py-0.5 rounded">
                  {item.category}
                </span>
                <span className="font-sans text-xs text-ink-muted flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {item.date}
                </span>
              </div>

              <h3 className="font-serif font-bold text-navy text-xl mb-2 group-hover:text-red transition-colors">
                {item.title}
              </h3>

              <p className="font-sans text-ink-muted text-sm leading-relaxed mb-4">
                {item.excerpt}
              </p>

              <Link
                to={item.href}
                className="font-serif text-red text-sm font-bold hover:text-red-dark transition-colors flex items-center gap-1 group/link"
              >
                Đọc tiếp
                <ArrowRight
                  className="w-4 h-4 group-hover/link:translate-x-1 transition-transform"
                />
              </Link>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
