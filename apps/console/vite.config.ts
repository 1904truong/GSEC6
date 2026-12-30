import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Console (Giáo viên + Admin): gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev.
// Giữ header Host (changeOrigin: false): wrangler dựng URL theo Host nên lớp kiểm Origin thấy cùng nguồn như khi chạy thật.
// Ở máy, Console mở qua địa chỉ của app học sinh, tại /console/ (xem apps/student/vite.config.ts); kênh tải lại nóng nối thẳng về cổng 5181.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: command === 'serve' && !isPreview ? '/console/' : '/',
  define: command === 'serve' && !isPreview ? { 'import.meta.env.VITE_STUDENT_PATH': JSON.stringify('/') } : {},
  server: { port: Number(process.env.GSEC_PORT ?? 5181), strictPort: true, ws: { clientPort: Number(process.env.GSEC_PORT ?? 5181) }, proxy: { '/api': { target: process.env.GSEC_API ?? 'http://127.0.0.1:8790', changeOrigin: false } }, host: true },
  // e2e chạy bản build qua `vite preview` ở cổng riêng (GSEC_PORT), cùng proxy /api.
  preview: { port: Number(process.env.GSEC_PORT ?? 4181), strictPort: true, proxy: { '/api': { target: process.env.GSEC_API ?? 'http://127.0.0.1:8790', changeOrigin: false } } },
  build: { sourcemap: false, target: 'es2022' },
}));
