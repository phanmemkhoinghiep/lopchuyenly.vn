/**
 * 3 liên kết của chúng tôi — Vật lý + Âm nhạc + Tình bạn.
 */
export interface Pillar {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  color: string;
}

export const PILLARS: Pillar[] = [
  {
    id: 'gia-toc-ky-uc',
    title: 'Gia Tốc Ký Ức',
    subtitle: 'Quá khứ tăng tốc',
    description: 'Từ lớp học cũ đến hôm nay, kỷ niệm cứ tăng tốc theo năm tháng — nhưng ta chọn giữ lại những khoảnh khắc đẹp nhất.',
    icon: '⚡',
    color: '#A93226',
  },
  {
    id: 'trong-luc-tinh-ban',
    title: 'Trọng Lực Tình Bạn',
    subtitle: 'Kéo về một điểm',
    description: 'Dù đi xa đến đâu, tình bạn 30 năm vẫn kéo tất cả về cùng một mái trường, cùng một lớp Chuyên Lý.',
    icon: '🧲',
    color: '#1A365D',
  },
  {
    id: 'tan-so-vinh-cuu',
    title: 'Tần Số Vĩnh Cửu',
    subtitle: 'Cùng hát một bài',
    description: 'Cùng nhau hát lại những ca khúc thập niên 90 — một tần số chỉ lớp mình mới nghe thấy, mãi không tắt.',
    icon: '🎵',
    color: '#6B5B47',
  },
];