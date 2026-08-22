/**
 * Chương trình sự kiện 10.10.2026.
 */
export interface ScheduleItem {
  time: string;
  title: string;
  description: string;
}

export const SCHEDULE: ScheduleItem[] = [
  {
    time: '16:00',
    title: 'Đón khách & Check-in',
    description: 'Đăng ký, nhận kỷ vật, chụp ảnh check-in.',
  },
  {
    time: '16:30',
    title: 'Khai mạc',
    description: 'Lời chào mừng, giới thiệu diễn viên.',
  },
  {
    time: '17:00',
    title: 'Gia Tốc Ký Ức — Slideshow 30 năm',
    description: 'Hình ảnh từ những ngày tháng học sinh đến nay.',
  },
  {
    time: '17:30',
    title: 'Game "Gọi lại những nụ cười"',
    description: 'Đoán tên từ ảnh thời xưa.',
  },
  {
    time: '18:00',
    title: 'Trọng Lực Tình Bạn — Tâm sự',
    description: 'Chia sẻ câu chuyện, cảm xúc.',
  },
  {
    time: '18:30',
    title: 'Tần Số Vĩnh Cửu — Đêm nhạc',
    description: 'Nhạc thập niên 90, giao lưu văn nghệ.',
  },
  {
    time: '19:30',
    title: 'Khai tiệc & Giao lưu',
    description: 'Ăn tối, trò chuyện tự do.',
  },
  {
    time: '20:30',
    title: 'Kết thúc',
    description: 'Chụp ảnh tập thể, chia tay.',
  },
];