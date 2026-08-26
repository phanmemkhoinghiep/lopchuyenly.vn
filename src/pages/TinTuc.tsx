/**
 * Tin tức — trang tin tức của lớp Chuyên Lý 93-96
 * Dữ liệu lấy từ API backend (GET /news) — bài viết được đăng tự động
 * bởi bot bên ngoài, admin duyệt trước khi hiển thị public.
 *
 * Admin (role='admin') thấy thêm banner "Tin chờ duyệt" + panel duyệt tin.
 */

import { motion } from 'framer-motion';
import { useEffect, useState, useCallback } from 'react';
import { Calendar, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { tokens } from '@/styles/tokens';
import CategoryFilter from '@/components/news/CategoryFilter';
import ModerationPanel from '@/components/news/ModerationPanel';

interface TinTucPost {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  source_url: string | null;
  category_id: number | null;
  category_name: string | null;
  published_at: string;
  created_at: string;
  is_published: number;
  external_id: string | null;
  source: string;
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

export default function TinTuc() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [posts, setPosts] = useState<TinTucPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModeration, setShowModeration] = useState(false);
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  const fetchPosts = useCallback(async (categoryId: number | null) => {
    setLoading(true);
    setError(null);
    try {
      const qs = categoryId ? `?category=${categoryId}` : '';
      const data = await api.get<TinTucPost[]>(`/news/${qs}`);
      setPosts(data);
    } catch (e: any) {
      setError(e?.message || 'Lỗi tải tin tức');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await api.get<Category[]>('/news/categories');
      setCategories(data);
    } catch {
      // Không block trang nếu lỗi categories
    }
  }, []);

  const fetchPendingCount = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const data = await api.get<TinTucPost[]>('/news/pending');
      setPendingCount(data.length);
    } catch {
      setPendingCount(null);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchPosts(selectedCategory);
  }, [selectedCategory, fetchPosts]);

  useEffect(() => {
    fetchCategories();
    fetchPendingCount();
  }, [fetchCategories, fetchPendingCount]);

  const handleCategorySelect = (categoryId: number | null) => {
    setSelectedCategory(categoryId);
  };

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

  return (
    <section className="py-20 px-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="font-serif font-bold text-navy text-4xl mb-3">
            Tin Tức
          </h1>
          <p className="font-handwriting text-ink-muted text-lg">
            Cập nhật mới nhất về sự kiện 30 năm Chuyên Lý 93-96
          </p>
        </motion.div>

        {/* Admin banner */}
        {isAdmin && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mb-6 bg-navy/5 border border-navy/20 rounded-lg p-4 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-navy" />
              <span className="font-serif text-navy text-sm font-bold">
                {pendingCount === null
                  ? 'Quản trị viên'
                  : pendingCount > 0
                    ? `Có ${pendingCount} tin chờ duyệt`
                    : 'Không có tin chờ duyệt'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowModeration((v) => !v)}
              className="px-4 py-2 bg-navy text-paper font-serif text-sm font-bold rounded hover:bg-red transition-colors"
              style={{ boxShadow: tokens.shadow.paper }}
            >
              {showModeration ? 'Đóng panel duyệt tin' : 'Duyệt tin'}
            </button>
          </motion.div>
        )}

        {/* Moderation panel (admin only) */}
        {isAdmin && showModeration && (
          <ModerationPanel
            categories={categories}
            onClose={() => {
              setShowModeration(false);
              fetchPendingCount();
              fetchPosts(selectedCategory);
            }}
          />
        )}

        {/* Category filter */}
        <CategoryFilter
          categories={categories}
          selected={selectedCategory}
          onSelect={handleCategorySelect}
          loading={categories.length === 0}
        />

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <p className="font-handwriting text-ink-muted text-xl">
              Đang tải tin tức...
            </p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-16">
            <p className="font-sans text-red text-sm">⚠️ {error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && posts.length === 0 && (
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
        <div className="space-y-6 mt-4">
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
                  {item.category_name || 'Tin tức'}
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