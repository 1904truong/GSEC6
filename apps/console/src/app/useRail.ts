// Cột trái thu còn icon: iPad dọc, và lúc soạn bài để biểu mẫu với xem trước đủ chỗ. Hai mốc này phải khớp @media trong frame.css.
import { useSyncExternalStore } from 'react';

const media = (query: string) => ({
  subscribe: (changed: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', changed);
    return () => m.removeEventListener('change', changed);
  },
  matches: () => window.matchMedia(query).matches,
});

const phone = media('(max-width: 599px)');
const narrow = media('(max-width: 1023px)');

/** Điện thoại không có rail: cả cột nằm trong ngăn kéo ☰. */
export function useRail(editing: boolean): boolean {
  const isPhone = useSyncExternalStore(phone.subscribe, phone.matches);
  const isNarrow = useSyncExternalStore(narrow.subscribe, narrow.matches);
  return !isPhone && (isNarrow || editing);
}
