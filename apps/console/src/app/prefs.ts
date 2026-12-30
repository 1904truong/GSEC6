// Lựa chọn nhỏ của Console nhớ trên máy (trang mở gần nhất). Không lưu thông tin cá nhân; trình duyệt chặn localStorage thì bỏ qua.
const PREFIX = 'gsec.console.';

export const prefs = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch {
      /* không nhớ được thì thôi */
    }
  },
};
