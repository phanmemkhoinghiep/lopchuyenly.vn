/**
 * Timeline 30 năm (1993-2026) — slideshow chia theo 5 giai đoạn.
 */
export interface TimelineItem {
  period: string;
  title: string;
  description: string;
  image?: string;
}

export const TIMELINE: TimelineItem[] = [
  {
    period: '1993-1996',
    title: 'Những năm tháng học sinh',
    description: 'Lớp 10A4 Chuyên Lý, THPT Lê Quý Đôn Hà Đông. Những buổi truy bài, những bài kiểm tra, những kỷ niệm sân trường.',
  },
  {
    period: '1996-2006',
    title: 'Mười năm đầu chia xa',
    description: 'Tốt nghiệp, đi học xa, đi làm. Những cái viết tay gửi qua thư, những buổi gặp lại thăm lão.',
  },
  {
    period: '2006-2016',
    title: 'Gia đình và sự nghiệp',
    description: 'Mỗi người một ngã rẽ, nhưng tình bạn vẫn giữ liên lạc. Những lần gặp nhau khi có dịp đặc biệt.',
  },
  {
    period: '2016-2023',
    title: 'Những lần gặp lại',
    description: 'Nhớ lại kỷ niệm cũ, những dịp kỷ niệm nhỏ. Bắt đầu nói về việc làm một lần gặp mặt lớn.',
  },
  {
    period: '2024-2026',
    title: 'Kỷ niệm 30 năm',
    description: 'Chuẩn bị cho buổi gặp mặt lớn. Lên kế hoạch, liên hệ mọi người, chuẩn bị kỷ vật.',
  },
];