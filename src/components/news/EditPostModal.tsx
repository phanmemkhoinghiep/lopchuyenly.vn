/**
 * EditPostModal — admin sửa nội dung tin tức (title/content/image_url/source_url/category_id).
 * Pattern A: backdrop + center card + close button (như InvitationPopup).
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { tokens } from '@/styles/tokens';

export interface EditablePost {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  source_url: string | null;
  category_id: number | null;
}

interface Category {
  id: number;
  name: string;
}

interface EditPostModalProps {
  post: EditablePost;
  categories: Category[];
  onClose: () => void;
  onSaved: (updated: EditablePost & { category_name?: string | null }) => void;
}

export default function EditPostModal({
  post,
  categories,
  onClose,
  onSaved,
}: EditPostModalProps) {
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [imageUrl, setImageUrl] = useState(post.image_url || '');
  const [sourceUrl, setSourceUrl] = useState(post.source_url || '');
  const [categoryId, setCategoryId] = useState<number | null>(post.category_id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        title,
        content,
        image_url: imageUrl || null,
        source_url: sourceUrl || null,
        category_id: categoryId,
      };
      const updated = await api.patch<EditablePost & { category_name?: string | null }>(
        `/news/${post.id}`,
        payload,
      );
      onSaved(updated);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Lỗi khi lưu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[80] bg-navy/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.25, delay: 0.1 }}
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 overflow-y-auto"
      >
        <div
          className="relative max-w-2xl w-full bg-paper rounded-lg shadow-2xl border-4 border-paper-deep my-8"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-paper-deep/30 rounded-full hover:bg-paper-deep/50 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-5 h-5 text-navy" />
          </button>

          <div className="p-6 space-y-4">
            <h2 className="font-serif font-bold text-navy text-2xl mb-2">
              Sửa tin tức
            </h2>

            <div>
              <label className="font-stamp text-[10px] text-red uppercase tracking-wider mb-1 block">
                Tiêu đề
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                className="w-full px-3 py-2 bg-paper border border-paper-deep rounded font-serif text-navy focus:outline-none focus:border-red"
              />
            </div>

            <div>
              <label className="font-stamp text-[10px] text-red uppercase tracking-wider mb-1 block">
                Nội dung
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={10000}
                rows={8}
                className="w-full px-3 py-2 bg-paper border border-paper-deep rounded font-sans text-ink text-sm focus:outline-none focus:border-red"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-stamp text-[10px] text-red uppercase tracking-wider mb-1 block">
                  Link ảnh
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-paper border border-paper-deep rounded font-sans text-ink text-sm focus:outline-none focus:border-red"
                />
              </div>
              <div>
                <label className="font-stamp text-[10px] text-red uppercase tracking-wider mb-1 block">
                  Link nguồn
                </label>
                <input
                  type="text"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://facebook.com/..."
                  className="w-full px-3 py-2 bg-paper border border-paper-deep rounded font-sans text-ink text-sm focus:outline-none focus:border-red"
                />
              </div>
            </div>

            <div>
              <label className="font-stamp text-[10px] text-red uppercase tracking-wider mb-1 block">
                Chuyên mục
              </label>
              <select
                value={categoryId ?? ''}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 bg-paper border border-paper-deep rounded font-sans text-ink text-sm focus:outline-none focus:border-red"
              >
                <option value="">— Chưa phân loại —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="font-sans text-red text-sm">⚠️ {error}</p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                style={{ boxShadow: tokens.shadow.paper }}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Đang lưu…' : 'Lưu'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-paper text-navy font-serif font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}