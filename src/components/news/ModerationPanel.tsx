/**
 * ModerationPanel — admin panel xem & xử lý tin chờ duyệt.
 * Hiển thị dạng thumbnail grid (h-32 image), mỗi card có [Sửa] [Duyệt] [Từ chối].
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Edit3, Calendar, History } from 'lucide-react';
import { api } from '@/lib/api';
import { tokens } from '@/styles/tokens';
import EditPostModal from './EditPostModal';

export interface PendingPost {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  source_url: string | null;
  category_id: number | null;
  category_name: string | null;
  published_at: string;
  created_at: string;
  external_id: string | null;
  source: string | null;
}

interface Category {
  id: number;
  name: string;
}

interface ModerationPanelProps {
  categories: Category[];
  onClose: () => void;
}

interface LogEntry {
  id: number;
  admin_name: string;
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso.slice(0, 16); }
};

export default function ModerationPanel({ categories, onClose }: ModerationPanelProps) {
  const [posts, setPosts] = useState<PendingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<PendingPost | null>(null);
  const [logsOf, setLogsOf] = useState<PendingPost | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [acting, setActing] = useState<number | null>(null);

  const fetchPending = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<PendingPost[]>('/news/pending');
      setPosts(data);
    } catch (e: any) {
      setError(e?.message || 'Lỗi tải tin chờ duyệt');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPending(); }, []);

  const handleApprove = async (post: PendingPost) => {
    setActing(post.id);
    try {
      await api.post(`/news/${post.id}/approve`, {});
      await fetchPending();
    } catch (e: any) {
      alert(`Duyệt lỗi: ${e?.message}`);
    } finally {
      setActing(null);
    }
  };

  const handleReject = async (post: PendingPost) => {
    if (!confirm(`Từ chối bài "${post.title}"?`)) return;
    setActing(post.id);
    try {
      await api.post(`/news/${post.id}/reject`, {});
      await fetchPending();
    } catch (e: any) {
      alert(`Từ chối lỗi: ${e?.message}`);
    } finally {
      setActing(null);
    }
  };

  const handleShowLogs = async (post: PendingPost) => {
    setLogsOf(post);
    setLogs([]);
    try {
      const data = await api.get<LogEntry[]>(`/news/${post.id}/logs`);
      setLogs(data);
    } catch (e: any) {
      alert(`Lỗi xem log: ${e?.message}`);
    }
  };

  return (
    <div className="mb-8 bg-paper border-2 border-paper-deep rounded-lg p-5" style={{ boxShadow: tokens.shadow.paper }}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif font-bold text-navy text-2xl">
          Tin chờ duyệt ({posts.length})
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-sm bg-paper-dark text-navy font-serif rounded hover:bg-paper-deep transition-colors border border-paper-deep"
        >
          Đóng
        </button>
      </div>

      {loading && (
        <p className="font-handwriting text-ink-muted text-center py-8">
          Đang tải…
        </p>
      )}

      {error && (
        <p className="font-sans text-red text-sm text-center py-4">⚠️ {error}</p>
      )}

      {!loading && !error && posts.length === 0 && (
        <p className="font-handwriting text-ink-muted text-center py-8">
          Không có tin chờ duyệt nào.
        </p>
      )}

      {!loading && posts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-paper border border-paper-deep rounded-lg overflow-hidden"
            >
              {post.image_url && (
                <div className="w-full h-32 overflow-hidden border-b border-paper-deep">
                  <img
                    src={post.image_url}
                    alt={post.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
              <div className="p-3">
                <div className="flex items-center justify-between mb-2">
                  {post.category_name && (
                    <span className="font-stamp text-[9px] text-red uppercase tracking-wider bg-red/5 border border-red/20 px-1.5 py-0.5 rounded">
                      {post.category_name}
                    </span>
                  )}
                  <span className="font-sans text-[10px] text-ink-muted flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(post.created_at)}
                  </span>
                </div>
                <h3 className="font-serif font-bold text-navy text-sm line-clamp-2 mb-1">
                  {post.title}
                </h3>
                <p className="font-sans text-ink-muted text-xs line-clamp-2 mb-3">
                  {post.content}
                </p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleApprove(post)}
                    disabled={acting === post.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-navy text-paper font-serif text-xs font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                  >
                    <Check className="w-3 h-3" /> Duyệt
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(post)}
                    disabled={acting === post.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red text-paper font-serif text-xs font-bold rounded hover:bg-red-dark transition-colors disabled:opacity-50"
                  >
                    <X className="w-3 h-3" /> Từ chối
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(post)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-paper text-navy font-serif text-xs font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors"
                  >
                    <Edit3 className="w-3 h-3" /> Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShowLogs(post)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-paper text-ink-muted font-serif text-xs font-bold rounded border border-paper-deep hover:bg-paper-dark transition-colors ml-auto"
                  >
                    <History className="w-3 h-3" /> Log
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {editing && (
        <EditPostModal
          post={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            fetchPending();
          }}
        />
      )}

      {/* Log modal */}
      <AnimatePresence>
        {logsOf && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[90] bg-navy/60 backdrop-blur-sm"
              onClick={() => setLogsOf(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            >
              <div
                className="relative max-w-lg w-full bg-paper rounded-lg shadow-2xl border-4 border-paper-deep"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-5">
                  <h3 className="font-serif font-bold text-navy text-lg mb-3">
                    Lịch sử — {logsOf.title.slice(0, 40)}…
                  </h3>
                  {logs.length === 0 ? (
                    <p className="font-handwriting text-ink-muted text-center py-4">Chưa có log</p>
                  ) : (
                    <ul className="space-y-2 max-h-96 overflow-y-auto">
                      {logs.map((log) => (
                        <li key={log.id} className="text-xs border-l-2 border-red pl-2 py-1">
                          <div className="font-serif font-bold text-navy">
                            {log.admin_name} — {log.action}
                            {log.field ? ` (${log.field})` : ''}
                          </div>
                          {log.old_value !== null && (
                            <div className="font-sans text-ink-muted line-through opacity-60">
                              {log.old_value}
                            </div>
                          )}
                          {log.new_value !== null && (
                            <div className="font-sans text-navy">{log.new_value}</div>
                          )}
                          <div className="font-sans text-ink-muted text-[10px]">
                            {formatDate(log.created_at)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={() => setLogsOf(null)}
                    className="mt-4 w-full px-3 py-2 bg-paper text-navy font-serif text-sm rounded border border-paper-deep hover:bg-paper-dark transition-colors"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}