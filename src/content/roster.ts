/**
 * Danh sách 44 thành viên lớp Chuyên Lý 93-96.
 * Từ init_db.py.
 */
export interface RosterMember {
  id: number;
  name: string;
  gmail: string | null;
  role: 'admin' | 'member' | 'teacher';
}

export const NAMES: RosterMember[] = [
  { id: 1, name: "Nguyễn Thị Thu Hà", gmail: null, role: 'member' },
  { id: 2, name: "Nguyễn Thị Vân Trang", gmail: null, role: 'member' },
  { id: 3, name: "Nguyễn Thị Hồng Thuý", gmail: "taravn.nguyen@gmail.com", role: 'member' },
  { id: 4, name: "Bùi Thị Thu Trang", gmail: null, role: 'member' },
  { id: 5, name: "Nguyễn Tiến Nam", gmail: null, role: 'member' },
  { id: 6, name: "Ngô Đức Thụ", gmail: null, role: 'member' },
  { id: 7, name: "Nghiêm Nhật Vũ", gmail: null, role: 'member' },
  { id: 8, name: "Tăng Quốc Hùng", gmail: null, role: 'member' },
  { id: 9, name: "Đinh Quốc Dũng", gmail: null, role: 'member' },
  { id: 10, name: "Cao Thế Anh", gmail: "mr.caotheanh@gmail.com", role: 'admin' },
  { id: 11, name: "Hoàng Mạnh Hải", gmail: null, role: 'member' },
  { id: 12, name: "Phạm Huy Hoàng", gmail: null, role: 'member' },
  { id: 13, name: "Vũ Anh Dũng", gmail: null, role: 'member' },
  { id: 14, name: "Từ Đức Tài", gmail: null, role: 'member' },
  { id: 15, name: "Nguyễn Đức Phúc", gmail: null, role: 'member' },
  { id: 16, name: "Hà Quang Hưng", gmail: "hunghq78@gmail.com", role: 'member' },
  { id: 17, name: "Nguyễn Viết Hưng", gmail: null, role: 'member' },
  { id: 18, name: "Nguyễn Ngọc Uyên", gmail: null, role: 'member' },
  { id: 19, name: "Nguyễn Thị Thoa", gmail: null, role: 'member' },
  { id: 20, name: "Đào Thị Thuý Liên", gmail: null, role: 'member' },
  { id: 21, name: "Hoàng Thị Minh Phương", gmail: null, role: 'member' },
  { id: 22, name: "Lê Thanh Tâm", gmail: null, role: 'member' },
  { id: 23, name: "Nguyễn Chí Hoàng", gmail: null, role: 'member' },
  { id: 24, name: "Trần Mạnh Toàn", gmail: null, role: 'member' },
  { id: 25, name: "Ninh Viết Thành", gmail: null, role: 'member' },
  { id: 26, name: "Lưu Tiến Cương", gmail: null, role: 'member' },
  { id: 27, name: "Phùng Khắc Năm", gmail: null, role: 'member' },
  { id: 28, name: "Lê Hải Yến", gmail: null, role: 'member' },
  { id: 29, name: "Lê Lan Anh", gmail: null, role: 'member' },
  { id: 30, name: "Đỗ Huy Lập", gmail: null, role: 'member' },
  { id: 31, name: "Nguyễn Ngọc Cường", gmail: null, role: 'member' },
  { id: 32, name: "An Hải Toàn", gmail: null, role: 'member' },
  { id: 33, name: "Nguyễn Huy Ngọc", gmail: null, role: 'member' },
  { id: 34, name: "Phạm Thị Trang", gmail: null, role: 'member' },
  { id: 35, name: "Nguyễn Thanh Hải", gmail: null, role: 'member' },
  { id: 36, name: "Bùi Anh Tuấn", gmail: null, role: 'member' },
  { id: 37, name: "Kiều Việt Phương", gmail: null, role: 'member' },
  { id: 38, name: "Lại Công Tâm", gmail: null, role: 'member' },
  { id: 39, name: "Tạ Thu Trang", gmail: null, role: 'member' },
  { id: 40, name: "Lê Phương Huyền", gmail: null, role: 'member' },
  { id: 41, name: "Từ Ngọc Thành", gmail: null, role: 'member' },
  { id: 42, name: "Nguyễn Mạnh Hưng", gmail: null, role: 'member' },
  { id: 43, name: "Nguyễn Hữu Chí", gmail: null, role: 'member' },
  { id: 44, name: "Nguyễn Thị Thanh Hương", gmail: null, role: 'member' },
];

export const ADMIN_EMAIL = 'mr.caotheanh@gmail.com';