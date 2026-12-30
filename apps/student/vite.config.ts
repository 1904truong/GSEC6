import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// App học sinh: gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev.
// Giữ header Host (changeOrigin: false): wrangler dựng URL theo Host nên lớp kiểm Origin thấy cùng nguồn như khi chạy thật.
// host: true để thử trên điện thoại qua mạng LAN (Kế hoạch v2 12.1 Q2).
// Ở máy, hai app chung địa chỉ này: Vite chuyển /console/ sang Console (cổng 5181). Bản build không đổi, mỗi app vẫn có hostname riêng (ADR 0001).
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  define: command === 'serve' && !isPreview ? { 'import.meta.env.VITE_CONSOLE_PATH': JSON.stringify('/console/') } : {},
  server: {
    port: Number(process.env.GSEC_PORT ?? 5180),
    strictPort: true,
    proxy: {
      '/api': { target: process.env.GSEC_API ?? 'http://127.0.0.1:8790', changeOrigin: false },
      '/console/': { target: 'http://127.0.0.1:5181', changeOrigin: false },
    },
    host: true,
  },
  // e2e chạy bản build qua `vite preview` ở cổng riêng (GSEC_PORT), cùng proxy /api.
  preview: { port: Number(process.env.GSEC_PORT ?? 4180), strictPort: true, proxy: { '/api': { target: process.env.GSEC_API ?? 'http://127.0.0.1:8790', changeOrigin: false } } },
  build: { sourcemap: false, target: 'es2022' },
}));
