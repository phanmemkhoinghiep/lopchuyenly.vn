import { useEffect, useState, useRef } from 'react';
import { api, ApiError } from '@/lib/api';
import AuthGate from '../components/auth/AuthGate';
import type { RosterMember } from '@/content/roster';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';
import ImageComparisonSlider from '../components/kyy/ImageComparisonSlider';
import CommentItem from '../components/shared/CommentItem';
import { NAMES } from '@/content/roster';
import { placeholderCaption, getOrCreateFingerprint } from '@/lib/commentHelpers';

// Placeholder ảnh đục (1x1 px) để slider luôn có src
const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

export default function KyYeu() {
  return (
    <AuthGate pageTitle="Kỷ Yếu Chuyên Lý 93-96">
      {(claim: RosterMember) => <KyYeuContent claim={claim} />}
    </AuthGate>
  );
}

function KyYeuContent({ claim }: { claim: RosterMember }) {
  const [compareLeft, setCompareLeft] = useState<string | null>(null);
  const [compareRight, setCompareRight] = useState<string | null>(null);
  const [loadingCompare, setLoadingCompare] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [uploadCompareLeft, setUploadCompareLeft] = useState(false);
  const [uploadCompareRight, setUploadCompareRight] = useState(false);


  // Fingerprint (anonymous like/share identity)
  const fpsKey = 'kyyeu_fp';
  const getFingerprint = (): string => getOrCreateFingerprint(fpsKey);

  // Part 1: Compare Slider
  // Chọn member để xem slider — mặc định là chính user. Click thumbnail bên dưới chuyển member.
  // Persist selection để không bị reset khi refresh trang
  const COMPARE_MEMBER_KEY = 'kyyeu_compare_member';
  const [compareMember, setCompareMemberRaw] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(COMPARE_MEMBER_KEY);
      return saved || claim.name;
    } catch {
      return claim.name;
    }
  });
  const setCompareMember = (name: string) => {
    setCompareMemberRaw(name);
    try { localStorage.setItem(COMPARE_MEMBER_KEY, name); } catch { /* ignore */ }
  };
  // Local edit lock: khi true → slider draggable, overlay upload ẩn — dùng cho slider của chính user
  const isOwnSlider = compareMember === claim.name;
  const [sliderLocked, setSliderLocked] = useState(false);
  const compareLeftInputRef = useRef<HTMLInputElement>(null);
  const compareRightInputRef = useRef<HTMLInputElement>(null);
  const [compareCaption, setCompareCaption] = useState<string>(placeholderCaption());
  const [editingCompareCaption, setEditingCompareCaption] = useState(false);
  const [compareLikeCount, setCompareLikeCount] = useState(0);
  const [compareCommentCount, setCompareCommentCount] = useState(0);
  const [compareLiked, setCompareLiked] = useState(false);
  const [compareComments, setCompareComments] = useState<Array<{id:number;user_name:string;content:string;created_at:string;like_count?:number;liked?:boolean}>>([]);
  const [compareCommentInput, setCompareCommentInput] = useState('');
  const [allMemberThumbs, setAllMemberThumbs] = useState<Array<{member_name:string;slider_url:string|null}>>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(true);

  const refreshCompare = () => {
    // Clear ngay lập tức để không hiển thị ảnh cũ của member khác khi đang fetch
    setCompareLeft(null);
    setCompareRight(null);
    setLoadingCompare(true);
    api.get<{ left?: string | null; right?: string | null; caption?: string|null; like_count?: number; comment_count?: number; error?: string }>(
      `/kyyeu-compare-slider/${encodeURIComponent(compareMember)}`
    )
      .then((data) => {
        // Ảnh past (left) luôn ở trái, ảnh current (right) luôn ở phải.
        // ImageComparisonSlider: beforeSrc (bg, bên PHẢI sau handle) = current/right
        //                        afterSrc (overlay, bên TRÁI trước handle) = past/left
        setCompareLeft(data.left || null);
        setCompareRight(data.right || null);
        setCompareCaption(data.caption || placeholderCaption());
        setCompareLikeCount(data.like_count || 0);
        setCompareCommentCount(data.comment_count || 0);
        setError(data.error || null);
      })
      .catch((err: ApiError) => setError(err.message))
      .finally(() => setLoadingCompare(false));
  };

  const refreshCompareComments = () => {
    api.get<{ comments?: Array<{id:number;user_name:string;content:string;created_at:string;like_count?:number;liked?:boolean}> }>(
      `/kyyeu-compare-comments/${encodeURIComponent(compareMember)}`,
      { headers: { 'X-Fingerprint': getFingerprint() } }
    )
      .then((data) => setCompareComments(data.comments || []))
      .catch(() => {});
  };

  const toggleCompareLike = async () => {
    try {
      const res = await api.post<{ liked: boolean; like_count: number }>(
        `/kyyeu-compare-toggle-like/${encodeURIComponent(compareMember)}`,
        { fingerprint: getFingerprint() },
      );
      setCompareLiked(res.liked);
      setCompareLikeCount(res.like_count);
    } catch { /* ignore */ }
  };

  const toggleCompareCommentLike = async (commentId: number) => {
    // Optimistic update — đổi state ngay, rollback nếu lỗi
    setCompareComments((prev) => prev.map((c) =>
      c.id === commentId
        ? { ...c, liked: !c.liked, like_count: Math.max(0, (c.like_count || 0) + (c.liked ? -1 : 1)) }
        : c
    ));
    try {
      const res = await api.post<{ liked: boolean; like_count: number }>(
        `/kyyeu-compare-comment-toggle-like/${commentId}`,
        {},
        { headers: { 'X-Fingerprint': getFingerprint() } }
      );
      setCompareComments((prev) => prev.map((c) =>
        c.id === commentId ? { ...c, liked: res.liked, like_count: res.like_count } : c
      ));
    } catch {
      // Rollback
      setCompareComments((prev) => prev.map((c) =>
        c.id === commentId
          ? { ...c, liked: !c.liked, like_count: Math.max(0, (c.like_count || 0) + (c.liked ? 1 : -1)) }
          : c
      ));
    }
  };

  const submitCompareComment = async () => {
    const text = compareCommentInput.trim();
    if (!text) return;
    try {
      const res = await api.post<{ comment: {id:number;user_name:string;content:string;created_at:string}; comment_count: number }>(
        `/kyyeu-compare-comments/${encodeURIComponent(compareMember)}`,
        { content: text },
      );
      const newComment = res.comment || { id: Date.now(), user_name: claim.name, content: text, created_at: new Date().toISOString() };
      setCompareComments((prev) => [...prev, newComment]);
      setCompareCommentCount(res.comment_count);
      setCompareCommentInput('');
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Gửi bình luận thất bại';
      alert(msg);
    }
  };

  const saveCompareCaption = async () => {
    const caption = compareCaption.trim();
    if (caption.length > 200) {
      alert('Caption tối đa 200 ký tự');
      return;
    }
    setEditingCompareCaption(true);
    try {
      const res = await api.post<{ caption: string }>(
        `/kyyeu-compare-caption/${encodeURIComponent(compareMember)}`,
        { caption },
      );
      setCompareCaption(res.caption || caption);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Lưu thất bại';
      alert(msg);
    } finally {
      setEditingCompareCaption(false);
    }
  };

  const fetchAllThumbs = () => {
    setLoadingThumbs(true);
    api.get<{ thumbnails?: Array<{member_name:string;folder_id:string;slider_url:string|null|undefined}> }>(
      `/kyyeu-all-slider-thumbnails`
    )
      .then((data) => {
        setAllMemberThumbs((data.thumbnails || []).map((t) => ({
          member_name: t.member_name,
          slider_url: t.slider_url || null,
        })));
      })
      .catch(() => setAllMemberThumbs([]))
      .finally(() => setLoadingThumbs(false));
  };

  const handleCompareUpload = async (side: 'left' | 'right', file: File) => {
    if (file.type.startsWith('video/')) {
      setUploadErr('Chỉ chấp nhận ảnh (jpg, png, gif...)');
      return;
    }
    if (side === 'left') setUploadCompareLeft(true);
    else setUploadCompareRight(true);
    setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.postForm<{ id: string; side: string; view_url: string }>(
        `/kyyeu-compare-upload/${side}`,
        fd,
      );
      refreshCompare();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Upload thất bại';
      setUploadErr(msg);
    } finally {
      if (side === 'left') setUploadCompareLeft(false);
      else setUploadCompareRight(false);
    }
  };

  // Lock state do user điều khiển (không auto-lock khi đủ 2 ảnh).
  // - Click vào thumbnail của mình → unlock (cho phép edit/upload)
  // - Click vào thumbnail của người khác → lock (không edit được)
  // - Nút "Chỉnh sửa" trên Part 1 toggle thủ công
  // Trước đây có auto-lock khi đủ 2 ảnh gây race condition với click handler,
  // không cho user upload lại ảnh của chính mình.

  // Force-refresh khi user click lại cùng 1 thumbnail (React bỏ qua nếu value identical)
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    refreshCompare();
    refreshCompareComments();
    fetchAllThumbs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareMember, claim.name, refreshTick]);

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="font-serif font-bold text-navy text-5xl mb-4">Kỷ Yếu</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-4">Thời gian đã làm thay đổi chúng ta như thế nào</p>
          <p className="font-serif text-ink-muted text-sm">Xin chào {claim.name}!</p>
        </div>

        {/* Part 1: Compare Slider */}
        <div id="ky-yeu-compare-section" className="mb-12">
          <PaperCard rotate={1}>
            <MaskingTape />
            <Stamp>Trước / Sau</Stamp>
            {loadingCompare ? (
              <p className="text-center font-handwriting text-ink-muted">Đang tải...</p>
            ) : error && !compareLeft && !compareRight ? (
              <p className="text-center font-handwriting text-red">{error}</p>
            ) : (
              <div className="relative">
                {uploadErr && (
                  <p className="font-serif text-red text-sm text-center mb-2">{uploadErr}</p>
                )}

                {/* Tiêu đề: Kỷ yếu của {compareMember} — font lớn, hàng trên caption */}
                <h3 className="font-serif text-navy text-2xl md:text-3xl font-bold mb-3 text-center">
                  Kỷ yếu của {compareMember}
                </h3>
                <div className="mb-3 flex items-center justify-center gap-2">
                  {(isOwnSlider && !sliderLocked && editingCompareCaption) ? (
                    <>
                      <input
                        type="text"
                        value={compareCaption}
                        onChange={(e) => setCompareCaption(e.target.value)}
                        className="flex-1 max-w-md px-3 py-1.5 border border-ink/20 rounded font-serif text-base text-center focus:outline-none focus:ring-2 focus:ring-amber/40"
                        placeholder="Nhập caption..."
                        autoFocus
                      />
                      <button
                        onClick={saveCompareCaption}
                        className="px-3 py-1 bg-amber/20 text-amber border border-amber/40 rounded font-handwriting text-sm hover:bg-amber/30"
                      >
                        Lưu
                      </button>
                      <button
                        onClick={() => setEditingCompareCaption(false)}
                        className="px-3 py-1 font-serif text-sm text-ink/60 hover:text-ink"
                      >
                        Hủy
                      </button>
                    </>
                  ) : isOwnSlider && !sliderLocked ? (
                    <>
                      <p
                        className="font-serif text-base text-navy/80 cursor-pointer hover:text-navy"
                        onClick={() => setEditingCompareCaption(true)}
                        title="Click để sửa"
                      >
                        {compareCaption || placeholderCaption()}
                      </p>
                    </>
                  ) : (
                    <p className="font-serif text-base text-navy/80">
                      {compareCaption || placeholderCaption()}
                    </p>
                  )}

                  {/* Lock/Unlock buttons — chỉ hiển khi slider của mình */}
                  {isOwnSlider && (
                    <div className="flex items-center gap-2">
                      {sliderLocked ? (
                        <button
                          type="button"
                          onClick={() => setSliderLocked(false)}
                          className="px-2 py-1 bg-amber/20 text-amber border border-amber/40 rounded font-stamp text-xs uppercase tracking-wider hover:bg-amber/30"
                          title="Chỉnh sửa tiêu đề"
                        >
                          ✏️ Chỉnh sửa
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSliderLocked(true)}
                          className="px-2 py-1 bg-paper/90 text-navy border border-navy/30 rounded font-stamp text-xs uppercase tracking-wider hover:bg-paper"
                          title="Khóa lại để so sánh"
                        >
                          🔒 Khóa
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="relative">
                  {/* ImageComparisonSlider:
                      beforeSrc = current/right (bg, bên phải handle)
                      afterSrc = past/left (overlay, bên trái handle)
                      locked: true = KHÔNG kéo được, false = KÉO được
                      Khi sliderLocked = true → cho kéo (locked=false)
                      Khi sliderLocked = false → không kéo (locked=true) */}
                  <ImageComparisonSlider
                    beforeSrc={compareRight || BLANK_PNG}
                    afterSrc={compareLeft || BLANK_PNG}
                    beforeLabel={uploadCompareRight ? 'Đang tải...' : 'Hiện tại'}
                    afterLabel={uploadCompareLeft ? 'Đang tải...' : '1993-1996'}
                    locked={false}
                    hover={true}
                  />
                  {/* Hidden file inputs — phải đặt visibility thay vì display:none
                       để .click() programmatic hoạt động đúng trên mọi browser.
                       Đặt overlay click area làm <label> bọc input là cách đáng tin cậy nhất. */}
                  <input
                    ref={compareLeftInputRef}
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 w-px h-px opacity-0 pointer-events-none -z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleCompareUpload('left', file);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={compareRightInputRef}
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 w-px h-px opacity-0 pointer-events-none -z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleCompareUpload('right', file);
                      e.target.value = '';
                    }}
                  />
                  {/* Overlay upload zones — chỉ hiện khi:
                       - là slider của mình
                       - chưa lock
                       - (cho phép upload/replace bất kể đã có ảnh hay chưa) */}
                  {isOwnSlider && !sliderLocked && (
                    <button
                      type="button"
                      onClick={() => compareLeftInputRef.current?.click()}
                      className="absolute inset-y-0 left-0 w-1/2 bg-navy/20 hover:bg-navy/40 transition-all cursor-pointer flex items-center justify-center"
                      aria-label="Upload ảnh Trước"
                      title="Ấn để tải ảnh Trước (1993-1996) lên"
                    >
                      <span className="font-handwriting text-paper text-center font-bold drop-shadow">
                        Ấn để thêm ảnh Trước (1993-1996)
                      </span>
                    </button>
                  )}
                  {isOwnSlider && !sliderLocked && (
                    <button
                      type="button"
                      onClick={() => compareRightInputRef.current?.click()}
                      className="absolute inset-y-0 right-0 w-1/2 bg-navy/20 hover:bg-navy/40 transition-all cursor-pointer flex items-center justify-center"
                      aria-label="Upload ảnh Sau"
                      title="Ấn để tải ảnh Sau (hiện tại) lên"
                    >
                      <span className="font-handwriting text-paper text-center font-bold drop-shadow">
                        Ấn để thêm ảnh Sau (hiện tại)
                      </span>
                    </button>
                  )}
                </div>

                {/* Like + Comment row (giống KyUc modal — KHÔNG share) */}
                <div className="mt-4 flex flex-col items-center gap-3">
                  <div className="flex items-center gap-6">
                    <button
                      onClick={toggleCompareLike}
                      className={`flex items-center gap-1 font-handwriting text-sm ${
                        compareLiked ? 'text-red' : 'text-ink/40 hover:text-red'
                      } transition-colors`}
                      title="Thích"
                    >
                      <span role="img" aria-label="heart">
                        {compareLiked ? '❤️' : '🤍'}
                      </span>
                      <span>{compareLikeCount}</span>
                    </button>
                    <span className="flex items-center gap-1 font-handwriting text-sm text-ink/40">
                      <span role="img" aria-label="comment">💬</span>
                      <span>{compareCommentCount}</span>
                    </span>
                  </div>

                  {/* Comment list */}
                  {compareComments.length > 0 && (
                    <div className="w-full max-w-md space-y-2">
                      {compareComments.map((c) => (
                        <CommentItem
                          key={c.id}
                          variant="compact"
                          comment={c}
                          onToggleLike={toggleCompareCommentLike}
                        />
                      ))}
                    </div>
                  )}

                  {/* Comment input */}
                  <div className="w-full max-w-md flex items-center gap-2">
                    <input
                      type="text"
                      value={compareCommentInput}
                      onChange={(e) => setCompareCommentInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') submitCompareComment(); }}
                      placeholder="Viết bình luận..."
                      className="flex-1 px-3 py-2 border border-ink/20 rounded font-serif text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
                    />
                    <button
                      onClick={submitCompareComment}
                      disabled={!compareCommentInput.trim()}
                      className="px-3 py-2 bg-amber/20 text-amber border border-amber/40 rounded font-handwriting text-sm hover:bg-amber/30 disabled:opacity-50"
                    >
                      Gửi
                    </button>
                  </div>
                </div>
              </div>
            )}
          </PaperCard>
        </div>

        {/* Part 2: All 44 members compare slider gallery */}
        <div className="mt-12">
          <PaperCard rotate={1}>
            <MaskingTape />
            <Stamp>Slide toàn bộ lớp</Stamp>
            {loadingThumbs ? (
              <p className="text-center font-handwriting text-ink-muted py-12">Đang tải...</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {NAMES.map((member) => {
                  const thumb = allMemberThumbs.find((t) => t.member_name === member.name);
                  const sliderUrl = thumb?.slider_url;
                  const isMyMember = member.name === claim.name;
                  return (
                    <div
                      key={member.id}
                      className="relative aspect-[3/2] rounded-lg overflow-hidden border border-ink/10 group cursor-pointer"
                      onClick={() => {
                        // Ấn vào bất kỳ thumbnail nào → load slider lên Part 1
                        setCompareMember(member.name);
                        // Force re-fetch ngay cả khi user click cùng thumbnail 2 lần liên tiếp
                        // (React useEffect bỏ qua nếu compareMember value identical)
                        setRefreshTick((t) => t + 1);
                        // Slider của mình: cho phép edit (giữ lock state hiện tại)
                        // Slider của người khác: auto-lock (không edit được)
                        if (isMyMember) {
                          setSliderLocked(false);
                        } else {
                          setSliderLocked(true);
                        }
                        // Scroll lên Part 1
                        const el = document.getElementById('ky-yeu-compare-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      title={`Slider của ${member.name}`}
                    >
                      {sliderUrl ? (
                        <img
                          src={sliderUrl}
                          alt={`Slider ${member.name}`}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        /* Placeholder xám cho 2 bên chưa có ảnh */
                        <div className="absolute inset-0 w-full h-full bg-gray-300 flex items-center justify-center">
                          <span className="font-stamp text-xs text-ink/40">Chưa có slide</span>
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent text-paper px-2 py-1">
                        <p className="font-stamp text-xs truncate">{member.name}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </PaperCard>
        </div>
      </div>
    </div>
  );
}