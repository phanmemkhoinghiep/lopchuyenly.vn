/**
 * Tin tức — trang tin tức của lớp Chuyên Lý 93-96
 * Dữ liệu lấy từ API backend (GET /tintuc) — bài viết được đăng tự động
 * bởi n8n bot từ Facebook của trường / các thành viên.
 */

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Calendar, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { tokens } from '@/styles/tokens';

interface TinTucPost {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  source_url: string | null;
  category: string;
  published_at: string;
  created_at: string;
  is_published: number;
  external_id: string | null;
  source: string;
}

export default function TinTuc() {
  const [posts, setPosts] = useState<TinTucPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<TinTucPost[]>('/tintuc')
      .then(setPosts)
      .catch((e: any) => setError(e?.message || 'Lỗi tải tin tức'))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  if (loading) {
    return (
      <section className="py-20 px-4">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-handwriting text-ink-muted text-xl">
            Đang tải tin tức...
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-20 px-4">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-sans text-red text-sm">⚠️ {error}</p>
        </div>
      </section>
    );
  }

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

        {/* Empty state */}
        {posts.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p className="font-handwriting text-ink-muted text-xl mb-4">
              Chưa có tin tức mới.
            </p>
            <p className="font-sans text-ink-muted text-sm">
              Hãy quay lại sau nhé!
            </p>
          </motion.div>
        )}

        {/* Article list */}
        <div className="space-y-6">
          {posts.map((item, i) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group bg-paper border border-paper-deep rounded-lg p-6 hover:shadow-lg transition-shadow"
              style={{ boxShadow: tokens.shadow.paper }}
            >
              {item.image_url && (
                <div className="mb-4 w-full h-48 rounded overflow-hidden border border-paper-deep">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover object-center group-hover:scale-102 transition-transform"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="flex items-start justify-between mb-3">
                <span className="font-stamp text-[10px] text-red uppercase tracking-wider bg-red/5 border border-red/20 px-2 py-0.5 rounded">
                  {item.category}
                </span>
                <span className="font-sans text-xs text-ink-muted flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(item.published_at)}
                </span>
              </div>

              <h3 className="font-serif font-bold text-navy text-xl mb-2 group-hover:text-red transition-colors line-clamp-2">
                {item.title}
              </h3>

              <p
                className="font-sans text-ink-muted text-sm leading-relaxed mb-4 line-clamp-3"
                dangerouslySetInnerHTML={{ __html: item.content.replace(/\n/g, '<br/>') }}
              />

              {item.source_url && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-serif text-red text-sm font-bold hover:text-red-dark transition-colors flex items-center gap-1 group/link"
                >
                  Xem nguồn
                  <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                </a>
              )}
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
