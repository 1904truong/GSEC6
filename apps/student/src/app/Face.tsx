// Ảnh đại diện tròn của học sinh: ảnh đã đặt; chưa có ảnh hoặc ảnh hỏng thì chữ cái đầu của tên gọi, riêng cỡ lớn ở hộp hồ sơ là hình người xám.
import { useState } from 'react';

/** Chữ cái đầu của tên gọi, là từ cuối trong họ tên: "Lê Báo Cáo" → "C". */
export function initial(name: string): string {
  return (name.normalize('NFC').trim().split(/\s+/).at(-1)?.[0] ?? '').toUpperCase();
}

function Person() {
  return (
    <svg viewBox="0 0 88 88">
      <circle cx="44" cy="35" r="17.5" />
      <ellipse cx="44" cy="88" rx="35" ry="29" />
    </svg>
  );
}

export function Face({ name, src, big = false }: { name: string; src: string | null; big?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  const none = big ? <Person /> : initial(name);
  return (
    <span className={big ? 'face face--big' : 'face'} aria-hidden="true">
      {src !== null && src !== broken ? <img src={src} alt="" onError={() => setBroken(src)} /> : none}
    </span>
  );
}
