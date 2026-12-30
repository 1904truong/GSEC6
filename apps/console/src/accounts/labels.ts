// Chữ của vai trò và trạng thái tài khoản (Spec 13.0 mục 12): ba cột Trạng thái, Mật khẩu, TOTP cũ gộp thành một.
import type { Account, Role } from '../app/apiClient';

export const ROLE: Record<Role, string> = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Admin' };
export const ROLES = Object.keys(ROLE) as Role[];

/** `kind` là màu chấm trước chữ. */
export function accountState(a: Pick<Account, 'status' | 'mustChangePassword'>): { kind: 'on' | 'wait' | 'off'; text: string } {
  if (a.status === 'disabled') return { kind: 'off', text: 'Đã khóa' };
  return a.mustChangePassword ? { kind: 'wait', text: 'Chờ đổi mật khẩu tạm' } : { kind: 'on', text: 'Đang dùng' };
}

/** Bỏ dấu tiếng Việt để tìm "nguyen" ra "Nguyễn". */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

export function matches(a: Account, query: string, role: Role | ''): boolean {
  return (role === '' || a.role === role) && plain(`${a.username} ${a.fullName ?? ''}`).includes(plain(query.trim()));
}
