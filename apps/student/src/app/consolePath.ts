// Đường dẫn Console khi hai app chung một địa chỉ (chỉ `pnpm dev`, đặt ở vite.config.ts). Bản build không có: mỗi app một hostname (ADR 0001).
export const consolePath = import.meta.env.VITE_CONSOLE_PATH as string | undefined;
