// Cỡ màn (Spec 5.1). Hai mốc này phải khớp @media trong app.css.
import { useSyncExternalStore } from 'react';

const media = (query: string) => ({
  subscribe: (changed: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', changed);
    return () => m.removeEventListener('change', changed);
  },
  matches: () => window.matchMedia(query).matches,
});

const wide = media('(min-width: 1024px)');
const roomy = media('(min-width: 600px) and (min-height: 600px), (min-width: 1024px)');

/** Máy tính, iPad ngang: đủ chỗ cho cột trái cạnh khung chat. */
export const useWide = (): boolean => useSyncExternalStore(wide.subscribe, wide.matches);

/** Máy tính và iPad cả hai chiều: đủ chỗ cho ba thẻ dưới ô nhập. */
export const useRoomy = (): boolean => useSyncExternalStore(roomy.subscribe, roomy.matches);
