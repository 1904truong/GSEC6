// Nút ⋯ ở cuối dòng (Spec 13.0 mục 4): việc ít dùng nằm trong menu, dòng chỉ còn một nút chính. Phím: mũi tên lên, xuống; Esc đóng.
import { IconButton, Icons } from '@gsec/ui';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

export interface MenuItem {
  label: string;
  icon: ReactNode;
  /** Việc làm người khác mất quyền hoặc mất dữ liệu: chữ đỏ. */
  bad?: boolean;
  onPick: () => void;
}

/** Cao nhất có thể của một mục (màn cảm ứng), để biết bên dưới nút còn đủ chỗ không. */
const ITEM_MAX = 44;

export function MoreMenu({ name, items }: { name: string; items: MenuItem[] }) {
  const [at, setAt] = useState<CSSProperties | null>(null);
  const area = useRef<HTMLSpanElement>(null);
  const open = at !== null;
  const button = () => area.current?.querySelector('button');
  const rows = () => [...(area.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];

  useEffect(() => {
    if (!open) return undefined;
    area.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const shut = () => setAt(null);
    const outside = (e: PointerEvent) => {
      if (!area.current?.contains(e.target as Node)) shut();
    };
    document.addEventListener('pointerdown', outside);
    // Menu đặt theo vị trí nút trên màn hình nên trang cuộn hay đổi cỡ thì đóng.
    window.addEventListener('scroll', shut, true);
    window.addEventListener('resize', shut);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', shut, true);
      window.removeEventListener('resize', shut);
    };
  }, [open]);

  const toggle = () => {
    const r = button()?.getBoundingClientRect();
    if (open || !r) return setAt(null);
    const right = window.innerWidth - r.right;
    const roomy = r.bottom + items.length * ITEM_MAX + 16 < window.innerHeight;
    setAt(roomy ? { right, top: r.bottom + 4 } : { right, bottom: window.innerHeight - r.top + 4 });
  };
  const close = () => {
    setAt(null);
    button()?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') setAt(null);
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const list = rows();
    list[(list.indexOf(document.activeElement as HTMLButtonElement) + step + list.length) % list.length]?.focus();
  };

  return (
    <span className="more" ref={area} onKeyDown={onKey}>
      <IconButton surface="desktop" tier="sm" variant="ghost" label={`Việc khác: ${name}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <Icons.Ellipsis size={16} />
      </IconButton>
      {at && (
        <span className="pop" role="menu" aria-label={`Việc khác: ${name}`} style={at}>
          {items.map((i) => (
            <button
              key={i.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={i.bad ? 'pop__item pop__item--bad' : 'pop__item'}
              onClick={() => {
                close();
                i.onPick();
              }}
            >
              {i.icon}
              {i.label}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
