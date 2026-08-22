/**
 * Helpers dùng chung cho Ký Ức + Kỷ Yếu: comment, fingerprint, format.
 */

export interface BaseComment {
  id: number;
  user_name?: string | null;
  content: string;
  created_at: string;
  like_count?: number;
  liked?: boolean;
}

// Random suffix (1 lần) để làm placeholder caption
const _RANDOM_SUFFIX = (() => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
})();

export function placeholderCaption(): string {
  return `Bức ảnh ${_RANDOM_SUFFIX}`;
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

// Tạo/lấy anonymous fingerprint dùng cho like/comment identity.
// key: tên biến localStorage (mỗi app context 1 key riêng)
export function getOrCreateFingerprint(key: string): string {
  let fp = localStorage.getItem(key);
  if (!fp) {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      fp = crypto.randomUUID();
    } else {
      fp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }
    localStorage.setItem(key, fp);
  }
  return fp;
}