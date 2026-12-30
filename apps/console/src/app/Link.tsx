// Đường dẫn tới một trang của Console: bấm thường thì đổi trang tại chỗ (có hỏi phần chưa lưu), Ctrl hoặc Shift thì để trình duyệt mở thẻ mới.
import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { hrefOf, useNav, type Route } from './route';

export function Link({ to, ...rest }: { to: Route } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'>) {
  const nav = useNav();
  const click = (e: MouseEvent) => {
    if (!nav || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    nav.go(to);
  };
  return <a {...rest} href={hrefOf(to)} onClick={click} />;
}
