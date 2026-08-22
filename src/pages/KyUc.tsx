import { useEffect, useMemo, useState } from 'react';
import { Heart, Share2, X, MessageCircle, Send } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import LoginRequiredPopup from '@/components/shared/LoginRequiredPopup';
import CommentItem from '@/components/shared/CommentItem';
import type { BaseComment } from '@/lib/commentHelpers';
import { placeholderCaption, getOrCreateFingerprint } from '@/lib/commentHelpers';

interface KyUcItem {
  id: number;
  drive_file_id: string;
  file_name?: string;
  mime_type?: string;
  description?: string;
  caption?: string | null;
  view_url: string;
  thumbnail_url?: string;
  full_url?: string;
  drive_url?: string;
  type: 'photo' | 'video';
  like_count: number;
  share_count: number;
  comment_count: number;
}

interface KyUcCollection {
  id: string;
  name: string;
  created_at?: string;
  image_count: number;
  thumbnails: string[];
}

type KyUcComment = BaseComment & {
  drive_file_id: string;
  user_id: number;
};

const FINGERPRINT_KEY = 'kyuc_fp';

const LIKE_KEY = (fileId: string) => `kyuc_liked_${fileId}`;
function isLikedLocally(fileId: string): boolean {
  return localStorage.getItem(LIKE_KEY(fileId)) === '1';
}
function setLikedLocally(fileId: string, liked: boolean) {
  if (liked) localStorage.setItem(LIKE_KEY(fileId), '1');
  else localStorage.removeItem(LIKE_KEY(fileId));
}

const HEIGHTS = ['h-56', 'h-64', 'h-72', 'h-80', 'h-96', 'h-[22rem]', 'h-[26rem]'];
function pickHeight(seed: number) {
  return HEIGHTS[(seed * 9301 + 49297) % HEIGHTS.length];
}

export default function KyUc() {
  const { user, isGuest, signIn } = useAuth();
  const [items, setItems] = useState<KyUcItem[]>([]);
  const [collections, setCollections] = useState<KyUcCollection[]>([]);
  const [looseCount, setLooseCount] = useState(0);
  const [viewMode, setViewMode] = useState<'collections' | 'gallery'>('collections');
  const [activeCollection, setActiveCollection] = useState<KyUcCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fingerprint = useMemo(() => getOrCreateFingerprint(FINGERPRINT_KEY), []);

  const [selectedItem, setSelectedItem] = useState<KyUcItem | null>(null);
  const [comments, setComments] = useState<KyUcComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [uploadOk, setUploadOk] = useState(false);
  const [uploadCollectionId, setUploadCollectionId] = useState<string>(''); // '' = root (no collection)

  // Create-collection modal
  const [showCreateCol, setShowCreateCol] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [creatingCol, setCreatingCol] = useState(false);
  const [createColErr, setCreateColErr] = useState<string | null>(null);

  const refreshCollections = () => {
    api.get<{ collections?: KyUcCollection[]; loose_count?: number; error?: string }>(
      '/kyuc-collections'
    )
      .then((data) => {
        if (!data) return;
        if (data.error) setError(data.error);
        setCollections(data.collections || []);
        setLooseCount(data.loose_count || 0);
      })
      .catch((err: any) => {
        // Không clear error khi chỉ là lỗi tạm thời; chỉ log
        console.warn('refreshCollections failed:', err?.message || err);
      });
  };

  const refreshGallery = () => {
    const target = activeCollection?.id;
    if (target) {
      api.get<{ items?: KyUcItem[]; error?: string } | null>(`/kyuc-collection/${encodeURIComponent(target)}`)
        .then((data) => {
          if (!data) return;
          if (data.error) setError(data.error);
          setItems(
            (data.items || []).map((it) => ({ ...it, comment_count: it.comment_count || 0 })),
          );
        })
        .catch((err: any) => console.warn('refreshGallery collection failed:', err?.message || err));
    } else {
      api.get<{ items?: KyUcItem[]; error?: string } | null>('/kyuc-gallery')
        .then((data) => {
          if (!data) return;
          if (data.error) setError(data.error);
          setItems(
            (data.items || []).map((it) => ({ ...it, comment_count: it.comment_count || 0 })),
          );
        })
        .catch((err: any) => console.warn('refreshGallery root failed:', err?.message || err));
    }
  };

  const handleUpload = async (file: File) => {
    if (file.type.startsWith('video/')) {
      setUploadErr('Chỉ chấp nhận ảnh (jpg, png, gif...)');
      return;
    }
    setUploading(true);
    setUploadErr(null);
    setUploadOk(false);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (uploadDesc.trim()) fd.append('description', uploadDesc.trim());
      if (uploadCollectionId) fd.append('collection_id', uploadCollectionId);
      await api.postForm<{ id: string; view_url: string; collection_id?: string }>('/kyuc-upload', fd);
      setUploadDesc('');
      setUploadOk(true);
      const input = document.getElementById('kyuc-upload-input') as HTMLInputElement | null;
      if (input) input.value = '';
      // Refresh collections grid + active view
      refreshCollections();
      refreshGallery();
    } catch (err: any) {
      const msg = err?.message || 'Upload thất bại';
      setUploadErr(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCollection = async () => {
    const name = newColName.trim();
    if (!name) {
      setCreateColErr('Tên bộ sưu tập trống');
      return;
    }
    setCreatingCol(true);
    setCreateColErr(null);
    try {
      const res = await api.post<{ id: string; name: string; existed: boolean }>(
        '/kyuc-create-collection',
        { name }
      );
      setUploadCollectionId(res.id);
      setNewColName('');
      setShowCreateCol(false);
      refreshCollections();
    } catch (err: any) {
      setCreateColErr(err?.message || 'Tạo bộ sưu tập thất bại');
    } finally {
      setCreatingCol(false);
    }
  };

  const openCollection = (col: KyUcCollection) => {
    setActiveCollection(col);
    setUploadCollectionId(col.id);
    setViewMode('gallery');
    setItems([]);
    setLoading(true);
    api.get<{ items?: KyUcItem[]; error?: string } | null>(`/kyuc-collection/${encodeURIComponent(col.id)}`)
      .then((data) => {
        if (!data) return;
        if (data.error) setError(data.error);
        setItems((data.items || []).map((it) => ({ ...it, comment_count: it.comment_count || 0 })));
      })
      .catch((err: any) => setError(err.message || 'Lỗi tải dữ liệu'))
      .finally(() => setLoading(false));
    // Scroll lên top
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToCollections = () => {
    setActiveCollection(null);
    setUploadCollectionId('');
    setViewMode('collections');
    setItems([]);
    setError(null);
    refreshCollections();
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    setLoading(true);
    // Load collections grid TRƯỚC (để user thấy ngay nếu có data).
    // Chỉ fail toàn diện nếu CẢ gallery lẫn collections đều lỗi.
    api.get<{ collections?: KyUcCollection[]; loose_count?: number; error?: string }>(
      '/kyuc-collections'
    )
      .then((data) => {
        if (!data) return;
        if (data.error) setError(data.error);
        setCollections(data.collections || []);
        setLooseCount(data.loose_count || 0);
      })
      .catch((err: any) => console.warn('collections load failed:', err?.message || err));

    api.get<{ items?: KyUcItem[]; error?: string } | null>('/kyuc-gallery')
      .then((data) => {
        if (!data) {
          setError('Máy chủ không trả dữ liệu');
          setItems([]);
          return;
        }
        if (data.error) setError(data.error);
        setItems(
          (data.items || []).map((it) => ({ ...it, comment_count: it.comment_count || 0 })),
        );
      })
      .catch((err: any) => setError(err.message || 'Lỗi tải dữ liệu'))
      .finally(() => setLoading(false));
  }, []);

  const handleLike = async (fileId: string, currentCount: number) => {
    const wasLiked = isLikedLocally(fileId);
    setItems((prev) =>
      prev.map((it) =>
        it.drive_file_id === fileId
          ? { ...it, like_count: Math.max(0, currentCount + (wasLiked ? -1 : 1)) }
          : it,
      ),
    );
    try {
      const res = await api.post<{ like_count: number; liked: boolean }>(
        `/kyuc-toggle-like/${fileId}`,
        { fingerprint },
      );
      setItems((prev) =>
        prev.map((it) =>
          it.drive_file_id === fileId ? { ...it, like_count: res.like_count } : it,
        ),
      );
      setLikedLocally(fileId, res.liked);
    } catch {
      setItems((prev) =>
        prev.map((it) =>
          it.drive_file_id === fileId ? { ...it, like_count: Math.max(0, currentCount) } : it,
        ),
      );
    }
  };

  const handleShare = async (item: KyUcItem) => {
    const driveUrl =
      item.drive_url || `https://drive.google.com/file/d/${item.drive_file_id}/view`;
    try {
      await navigator.clipboard.writeText(driveUrl);
    } catch {
      /* clipboard không khả dụng, fallback navigator.share sẽ xử lý */
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.description || item.caption || item.file_name || placeholderCaption(),
          text: item.description || 'Một kỷ vật từ Chuyên Lý 93-96',
          url: driveUrl,
        });
      } catch {
        /* user cancelled */
      }
    } else if (typeof window !== 'undefined') {
      try {
        await navigator.clipboard.writeText(driveUrl);
        alert('Đã copy link Google Drive:\n' + driveUrl);
      } catch {
        window.prompt('Copy link này:', driveUrl);
      }
    }
    setItems((prev) =>
      prev.map((it) =>
        it.drive_file_id === item.drive_file_id
          ? { ...it, share_count: (it.share_count || 0) + 1 }
          : it,
      ),
    );
    try {
      await api.post(`/kyuc-share/${item.drive_file_id}`, {});
    } catch {
      /* ignore */
    }
  };

  const openModal = async (item: KyUcItem) => {
    setSelectedItem(item);
    setComments([]);
    setCommentText('');
    setCommentError(null);
    setCommentsLoading(true);
    try {
      const data = await api.get<{ comments?: KyUcComment[] }>(
        `/kyuc-comments/${item.drive_file_id}`,
        { headers: { 'X-Fingerprint': fingerprint } },
      );
      setComments(data?.comments || []);
    } catch (err: any) {
      setCommentError(err.message || 'Không tải được bình luận');
    } finally {
      setCommentsLoading(false);
    }
  };

  const toggleCommentLike = async (commentId: number) => {
    // Optimistic update
    setComments((prev) => prev.map((c) =>
      c.id === commentId
        ? { ...c, liked: !c.liked, like_count: Math.max(0, (c.like_count || 0) + (c.liked ? -1 : 1)) }
        : c
    ));
    try {
      const res = await api.post<{ liked: boolean; like_count: number }>(
        `/kyuc-comment-toggle-like/${commentId}`,
        {},
        { headers: { 'X-Fingerprint': fingerprint } },
      );
      setComments((prev) => prev.map((c) =>
        c.id === commentId ? { ...c, liked: res.liked, like_count: res.like_count } : c
      ));
    } catch {
      // Rollback
      setComments((prev) => prev.map((c) =>
        c.id === commentId
          ? { ...c, liked: !c.liked, like_count: Math.max(0, (c.like_count || 0) + (c.liked ? 1 : -1)) }
          : c
      ));
    }
  };

  const closeModal = () => {
    setSelectedItem(null);
    setComments([]);
    setCommentText('');
    setCommentError(null);
    document.body.style.overflow = '';
  };

  const navigateModal = (dir: 'prev' | 'next') => {
    if (!selectedItem) return;
    const idx = items.findIndex((it) => it.drive_file_id === selectedItem.drive_file_id);
    const target = dir === 'prev' ? idx - 1 : idx + 1;
    if (target < 0 || target >= items.length) return;
    void openModal(items[target]);
  };

  useEffect(() => {
    if (!selectedItem) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowLeft') navigateModal('prev');
      else if (e.key === 'ArrowRight') navigateModal('next');
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedItem]);

  const submitComment = async () => {
    if (!selectedItem) return;
    if (isGuest) {
      setCommentError('Khách chỉ được xem bình luận. Đăng nhập thành viên để bình luận.');
      return;
    }
    if (!user) {
      setShowLoginPopup(true);
      return;
    }
    const text = commentText.trim();
    if (!text) return;
    setCommentSubmitting(true);
    setCommentError(null);
    try {
      const res = await api.post<{ comment: KyUcComment; comment_count: number }>(
        `/kyuc-comments/${selectedItem.drive_file_id}`,
        { content: text },
      );
      setComments((prev) => [...prev, res.comment]);
      setCommentText('');
      setItems((prev) =>
        prev.map((it) =>
          it.drive_file_id === selectedItem.drive_file_id
            ? { ...it, comment_count: res.comment_count }
            : it,
        ),
      );
      setSelectedItem((prev) =>
        prev ? { ...prev, comment_count: res.comment_count } : prev,
      );
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setShowLoginPopup(true);
        return;
      }
      setCommentError(err.message || 'Không gửi được bình luận');
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-6">
          <h1 className="font-serif font-bold text-navy text-5xl mb-4">Ký Ức</h1>
          <p className="font-handwriting text-navy/80 text-2xl">
            Mỗi bức ảnh, một câu chuyện
          </p>
          {isGuest && user && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber/15 border border-amber/40 rounded-full">
              <span className="font-stamp text-[10px] text-amber uppercase tracking-[0.2em]">// khách</span>
              <span className="font-handwriting text-navy/80 text-sm">
                Bạn đang xem với tư cách khách — có thể like ảnh, không bình luận hay upload.
              </span>
            </div>
          )}
        </div>

        {user && !isGuest && (
          <div className="mb-8 p-4 bg-paper-dark/20 rounded-lg border border-paper-deep/50">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  id="kyuc-upload-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                  }}
                />
                <label
                  htmlFor="kyuc-upload-input"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber/20 text-amber border border-amber/40 rounded-lg font-serif text-sm hover:bg-amber/30 transition cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Thêm ảnh vào Ký ức
                </label>
                <input
                  type="text"
                  placeholder="Mô tả (tuỳ chọn)"
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  className="w-full sm:w-64 px-3 py-2 border border-ink/20 rounded-lg font-serif text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
                  disabled={uploading}
                />
                {uploading && <span className="font-serif text-ink-muted text-sm">Đang tải...</span>}
                {uploadErr && <span className="font-serif text-red text-sm">{uploadErr}</span>}
                {uploadOk && !uploading && <span className="font-serif text-green text-sm">Đã tải lên!</span>}
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <label className="font-handwriting text-navy/80 text-sm shrink-0">Bộ sưu tập:</label>
                <select
                  value={uploadCollectionId}
                  onChange={(e) => setUploadCollectionId(e.target.value)}
                  disabled={uploading}
                  className="flex-1 px-3 py-1.5 border border-ink/20 rounded-lg font-serif text-sm bg-paper focus:outline-none focus:ring-2 focus:ring-amber/40"
                >
                  <option value="">— Thư mục gốc (chưa có bộ sưu tập nào) —</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.image_count} ảnh)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => { setShowCreateCol(true); setCreateColErr(null); }}
                  disabled={uploading}
                  className="px-3 py-1.5 bg-navy text-paper font-serif text-sm rounded-lg hover:bg-red transition-colors disabled:opacity-50"
                  title="Tạo bộ sưu tập mới"
                >
                  + Tạo mới
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Header bộ chọn: đang ở trong collection */}
        {activeCollection && viewMode === 'gallery' && (
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={backToCollections}
              className="px-3 py-1.5 bg-paper border border-ink/20 rounded-lg font-serif text-sm hover:bg-paper-dark transition-colors"
            >
              ← Quay lại
            </button>
            <h2 className="font-serif font-bold text-navy text-2xl">
              {activeCollection.name}
            </h2>
            <span className="font-handwriting text-ink-muted text-sm">
              ({activeCollection.image_count} ảnh)
            </span>
          </div>
        )}

        {/* Collections grid */}
        {viewMode === 'collections' && (collections.length > 0 || looseCount > 0) && (
          <div className="mb-8">
            <h2 className="font-serif font-bold text-navy text-2xl mb-4">Các Bộ sưu tập</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {collections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => openCollection(col)}
                  className="text-left bg-paper border border-paper-deep rounded-lg overflow-hidden hover:shadow-lg hover:border-amber/50 transition-all group"
                  title={`Mở bộ sưu tập ${col.name}`}
                >
                  <div className="relative aspect-[3/2] bg-paper-dark overflow-hidden">
                    {col.thumbnails.length === 0 ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
                        <span className="font-stamp text-xs text-ink/40">Trống</span>
                      </div>
                    ) : col.thumbnails.length === 1 ? (
                      <img
                        src={col.thumbnails[0]}
                        alt={col.name}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5">
                        {col.thumbnails.slice(0, 4).map((url, i) => (
                          <img
                            key={i}
                            src={url}
                            alt={`${col.name} ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0.2'; }}
                          />
                        ))}
                      </div>
                    )}
                    <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-paper/90 text-navy font-stamp text-[10px] rounded uppercase tracking-wider">
                      📁 Bộ sưu tập
                    </div>
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="font-handwriting text-navy text-sm font-bold truncate">{col.name}</p>
                    <p className="font-sans text-ink-muted text-xs">{col.image_count} ảnh</p>
                  </div>
                </button>
              ))}

              {/* Card cho ảnh lẻ (không thuộc collection) */}
              {looseCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollection(null);
                    setUploadCollectionId('');
                    setViewMode('gallery');
                    setItems([]);
                    setLoading(true);
                    api.get<{ items?: KyUcItem[]; error?: string } | null>('/kyuc-gallery')
                      .then((data) => {
                        if (!data) return;
                        setItems((data.items || []).map((it) => ({ ...it, comment_count: it.comment_count || 0 })));
                      })
                      .finally(() => setLoading(false));
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left bg-paper border border-paper-deep rounded-lg overflow-hidden hover:shadow-lg hover:border-amber/50 transition-all group"
                  title="Mở ảnh chưa thuộc bộ sưu tập nào"
                >
                  <div className="relative aspect-[3/2] bg-gray-200 flex items-center justify-center">
                    <span className="font-stamp text-ink-muted text-sm uppercase tracking-wider">Ảnh lẻ</span>
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="font-handwriting text-navy text-sm font-bold truncate">Chưa phân loại</p>
                    <p className="font-sans text-ink-muted text-xs">{looseCount} ảnh</p>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-center font-handwriting text-ink-muted text-lg">Đang tải...</p>
        ) : error && items.length === 0 ? (
          <div className="text-center bg-red/10 border-2 border-dashed border-red/40 rounded-lg p-8">
            <p className="font-handwriting text-red text-xl mb-2">⚠️ Không tải được</p>
            <p className="font-serif text-red/80 text-sm">{error}</p>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center bg-paper-dark/30 rounded-lg p-12 border-2 border-dashed border-paper-deep">
            <p className="font-handwriting text-ink-muted text-2xl mb-2">Chưa có kỷ vật nào.</p>
            <p className="font-serif text-ink-muted text-sm">
              Hãy quay lại sau — các bạn trong lớp đang tải lên những bức ảnh từ Google Drive.
            </p>
          </div>
        ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 [column-fill:_balance]">
            {items.map((item, i) => {
              const liked = isLikedLocally(item.drive_file_id);
              return (
                <article
                  key={item.drive_file_id}
                  className="break-inside-avoid mb-4 bg-paper border border-paper-deep shadow-md rounded overflow-hidden"
                  id={item.drive_file_id}
                >
                  <button
                    type="button"
                    onClick={() => openModal(item)}
                    className={`relative w-full ${pickHeight(item.id + i)} bg-paper-dark overflow-hidden block cursor-zoom-in`}
                    aria-label="Mở ảnh lớn"
                  >
                    {item.type === 'photo' ? (
                      <img
                        src={item.thumbnail_url || item.view_url}
                        alt={item.description || item.file_name || placeholderCaption()}
                        className="w-full h-full object-cover transition-opacity duration-300"
                        loading={i < 8 ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={i < 4 ? 'high' : 'auto'}
                        sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
                      />
                    ) : (
                      <iframe
                        src={item.view_url}
                        className="w-full h-full"
                        allow="autoplay; encrypted-media"
                        allowFullScreen
                        title={item.description || item.file_name}
                      />
                    )}
                  </button>

                  {item.description && (
                    <div className="px-3 py-2 bg-paper">
                      <p className="font-handwriting text-navy/90 text-base leading-snug">
                        {item.description}
                      </p>
                    </div>
                  )}

                  <div className="px-3 py-2 border-t border-paper-deep/50 flex items-center justify-between text-sm font-sans bg-paper">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(item.drive_file_id, item.like_count);
                      }}
                      className={`flex items-center gap-1.5 transition-colors ${
                        liked ? 'text-red' : 'text-ink-muted hover:text-red'
                      }`}
                      aria-pressed={liked}
                    >
                      <Heart className={`w-5 h-5 ${liked ? 'fill-red text-red' : ''}`} />
                      <span className="font-semibold tabular-nums">{item.like_count}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(item);
                      }}
                      className="flex items-center gap-1.5 text-ink-muted hover:text-navy transition-colors"
                    >
                      <Share2 className="w-5 h-5" />
                      <span className="font-semibold tabular-nums">{item.share_count || 0}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {showLoginPopup && (
        <LoginRequiredPopup
          onClose={() => setShowLoginPopup(false)}
          onSignIn={signIn}
          message="Vui lòng đăng nhập để bình luận về kỷ vật này."
        />
      )}

      {/* Create Collection Modal */}
      {showCreateCol && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-navy/75 backdrop-blur-sm"
          onClick={() => !creatingCol && setShowCreateCol(false)}
        >
          <div
            className="bg-paper rounded-lg shadow-2xl w-full max-w-md p-6 border border-paper-deep"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-navy text-2xl">Tạo bộ sưu tập mới</h3>
              <button
                type="button"
                onClick={() => setShowCreateCol(false)}
                disabled={creatingCol}
                className="text-ink-muted hover:text-red text-2xl leading-none disabled:opacity-50"
              >
                ×
              </button>
            </div>
            <p className="font-handwriting text-navy/80 text-sm mb-4">
              Bộ sưu tập = thư mục con trên Google Drive để nhóm các ảnh cùng chủ đề.
            </p>
            <input
              type="text"
              placeholder="Tên bộ sưu tập (VD: Ngày khai giảng 1993, Kỷ yếu, Đi chơi Hạ Long…)"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !creatingCol) handleCreateCollection();
              }}
              disabled={creatingCol}
              maxLength={80}
              autoFocus
              className="w-full px-3 py-2 border border-ink/20 rounded font-serif text-base focus:outline-none focus:ring-2 focus:ring-amber/40 disabled:bg-paper-dark"
            />
            {createColErr && (
              <p className="font-serif text-red text-sm mt-2">{createColErr}</p>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateCol(false)}
                disabled={creatingCol}
                className="px-3 py-1.5 font-serif text-sm text-ink/70 hover:text-ink disabled:opacity-50"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={handleCreateCollection}
                disabled={creatingCol || !newColName.trim()}
                className="px-4 py-1.5 bg-amber/20 text-amber border border-amber/40 rounded font-handwriting text-sm hover:bg-amber/30 disabled:opacity-50"
              >
                {creatingCol ? 'Đang tạo...' : '✓ Tạo bộ sưu tập'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedItem && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-navy/75 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="relative bg-paper max-w-5xl w-full max-h-[95vh] flex flex-col overflow-hidden rounded shadow-2xl"
            style={{ border: '1px solid rgba(217, 195, 154, 0.7)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Đóng"
              className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-paper hover:bg-paper-dark text-navy"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-black/90 flex items-center justify-center w-full max-h-[55vh] md:max-h-[60vh] relative">
              {(() => {
                const idx = items.findIndex((it) => it.drive_file_id === selectedItem.drive_file_id);
                const hasPrev = idx > 0;
                const hasNext = idx >= 0 && idx < items.length - 1;
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateModal('prev')}
                      disabled={!hasPrev}
                      aria-label="Ảnh trước"
                      className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-navy/30 hover:bg-navy/60 text-paper transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18 L9 12 L15 6" /></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateModal('next')}
                      disabled={!hasNext}
                      aria-label="Ảnh sau"
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-navy/30 hover:bg-navy/60 text-paper transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6 L15 12 L9 18" /></svg>
                    </button>
                  </>
                );
              })()}
              {selectedItem.type === 'photo' ? (
                <img
                  src={selectedItem.full_url || selectedItem.view_url}
                  alt={selectedItem.description || selectedItem.caption || placeholderCaption()}
                  className="max-h-[55vh] md:max-h-[60vh] w-full object-contain"
                  decoding="async"
                />
              ) : (
                <iframe
                  src={selectedItem.full_url || selectedItem.view_url}
                  className="w-full h-[55vh] md:h-[60vh]"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                  title={selectedItem.description || selectedItem.file_name}
                />
              )}
            </div>

            <div className="flex flex-col bg-paper w-full max-h-[40vh] md:max-h-[35vh]">
              <div className="p-4 border-b border-paper-deep/60">
                <h2 className="font-serif text-navy text-base mb-1">
                  {selectedItem.caption || selectedItem.description || placeholderCaption()}
                </h2>
                <CaptionEditor
                  drive_file_id={selectedItem.drive_file_id}
                  currentCaption={selectedItem.caption || ''}
                  onSaved={(cap) =>
                    setSelectedItem((prev) =>
                      prev ? { ...prev, caption: cap } : prev,
                    )
                  }
                />
                <div className="mt-3 flex items-center gap-4 text-sm font-sans text-ink-muted">
                  <button
                    type="button"
                    onClick={() => handleLike(selectedItem.drive_file_id, selectedItem.like_count)}
                    className={`flex items-center gap-1 transition-colors ${
                      isLikedLocally(selectedItem.drive_file_id)
                        ? 'text-red'
                        : 'text-ink-muted hover:text-red'
                    }`}
                    aria-pressed={isLikedLocally(selectedItem.drive_file_id)}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isLikedLocally(selectedItem.drive_file_id) ? 'fill-red text-red' : ''
                      }`}
                    />
                    <span className="font-semibold tabular-nums">{selectedItem.like_count}</span>
                  </button>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-4 h-4" />
                    <span className="font-semibold tabular-nums">{selectedItem.comment_count}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleShare(selectedItem)}
                    className="flex items-center gap-1 text-ink-muted hover:text-navy transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="font-semibold tabular-nums">
                      {selectedItem.share_count || 0}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-paper">
                {commentsLoading ? (
                  <p className="font-handwriting text-ink-muted text-center">Đang tải bình luận...</p>
                ) : comments.length === 0 ? (
                  <p className="font-handwriting text-ink-muted text-center">
                    Chưa có bình luận nào.
                  </p>
                ) : (
                  comments.map((c) => (
                    <CommentItem
                      key={c.id}
                      variant="modal"
                      comment={c}
                      onToggleLike={toggleCommentLike}
                    />
                  ))
                )}
                {/* Lỗi tạm thời không hiển thị khi list rỗng — chỉ log để debug */}
                {commentError && comments.length > 0 && (
                  <p className="font-sans text-red text-sm">{commentError}</p>
                )}
              </div>

              <div className="p-4 border-t border-paper-deep/60 bg-paper">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={user ? 'Viết bình luận của bạn...' : 'Đăng nhập để bình luận'}
                  disabled={!user || commentSubmitting}
                  rows={2}
                  maxLength={1000}
                  className="w-full resize-none border border-paper-deep rounded p-2 font-sans text-sm text-navy bg-paper focus:outline-none focus:ring-2 focus:ring-red/40 disabled:bg-paper-dark"
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submitComment();
                  }}
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-sans text-xs text-ink-muted">
                    {commentText.length}/1000
                  </span>
                  <button
                    type="button"
                    onClick={submitComment}
                    disabled={!user || !commentText.trim() || commentSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-navy text-paper font-serif text-sm font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    {commentSubmitting ? 'Đang gửi...' : 'Gửi'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CaptionEditorProps {
  drive_file_id: string;
  currentCaption: string;
  onSaved: (newCaption: string) => void;
}

function CaptionEditor({ drive_file_id, currentCaption, onSaved }: CaptionEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(currentCaption);
  const [saving, setSaving] = useState(false);
  const { user, isGuest } = useAuth();

  if (!user || isGuest) return null;

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.post<{ caption: string }>(
        `/kyuc-caption/${drive_file_id}`,
        { caption: draft },
      );
      onSaved(res.caption);
      setEditing(false);
    } catch (err: any) {
      alert(err?.message || 'Lưu caption thất bại');
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(currentCaption);
          setEditing(true);
        }}
        className="mt-2 inline-flex items-center gap-1 font-serif text-navy/70 hover:text-navy text-xs"
      >
        ✏️ Sửa caption
      </button>
    );
  }

  return (
    <div className="mt-2">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={2}
        maxLength={200}
        placeholder="Nhập caption..."
        className="w-full resize-none border border-paper-deep rounded p-2 font-sans text-sm text-navy bg-paper focus:outline-none focus:ring-2 focus:ring-red/40"
      />
      <div className="mt-1 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="px-3 py-1 font-serif text-sm text-ink-muted hover:text-navy"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="px-3 py-1 bg-amber/20 text-amber border border-amber/40 rounded font-serif text-xs hover:bg-amber/30 disabled:opacity-50"
        >
          {saving ? 'Lưu...' : 'Lưu'}
        </button>
      </div>
    </div>
  );
}