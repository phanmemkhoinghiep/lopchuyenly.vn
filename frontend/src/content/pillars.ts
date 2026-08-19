/**
 * 3 trụ cột chủ đề của kỷ niệm 30 năm.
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
    subtitle: 'Slideshow 30 năm',
    description: 'Hình ảnh từ những ngày tháng học sinh đến nay. Những kỷ niệm đã đi vào lịch sử của chúng ta.',
    icon: '⏱️',
    color: '#A93226',
  },
  {
    id: 'trong-luc-tinh-ban',
    title: 'Trọng Lực Tình Bạn',
    subtitle: '30 năm vẫn kéo mọi người về một điểm',
    description: 'Dù mưa nắng dù thời gian trôi qua, tình bạn của lớp chúng ta vẫn như ngày đầu tiên.',
    icon: '❤️',
    color: '#1A365D',
  },
  {
    id: 'tan-so-vinh-cuu',
    title: 'Tần Số Vĩnh Cửu',
    subtitle: 'Nhạc thập niên 90',
    description: 'Những ca khúc đã gắn liền với tuổi trẻ của chúng ta. Hát lại những bài hát năm xưa.',
    icon: '🎵',
    color: '#6B5B47',
  },
];