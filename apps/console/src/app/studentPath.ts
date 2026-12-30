// Đường dẫn app học sinh khi hai app chung một địa chỉ (chỉ `pnpm dev`, đặt ở vite.config.ts). Bản build không có: mỗi app một hostname (ADR 0001).
export const studentPath = import.meta.env.VITE_STUDENT_PATH as string | undefined;
