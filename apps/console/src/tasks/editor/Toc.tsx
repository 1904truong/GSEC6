// Mục lục của trang soạn (Spec 13.0 mục 13): bấm là tới đúng phần, phần đang xem được tô, phần còn lỗi có số.
import { useEffect, useRef, useState } from 'react';
import { domId, type Section, type SectionId } from './sections';

/** Phần nào có mép trên đã qua vạch này (tính từ đỉnh màn hình) là phần đang xem. */
const LINE = 140;

export function Toc({ items }: { items: Section[] }) {
  const box = useRef<HTMLElement>(null);
  /** Phần vừa bấm: khi trang đã cuộn hết cỡ, phần cuối không lên tới vạch được nên giữ phần người dùng chọn. */
  const picked = useRef<SectionId | null>(null);
  const [on, setOn] = useState<SectionId | undefined>(items[0]?.id);
  const ids = items.map((i) => i.id).join(' ');

  useEffect(() => {
    const list = ids.split(' ') as SectionId[];
    const look = (e: Event) => {
      const page = e.target;
      if (!(page instanceof Element) || !page.contains(box.current)) return;
      const end = page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
      if (!end) picked.current = null;
      const passed = list.filter((id) => (document.getElementById(domId(id))?.getBoundingClientRect().top ?? Infinity) < LINE);
      setOn(end ? (picked.current ?? list.at(-1)) : (passed.at(-1) ?? list[0]));
    };
    // Sự kiện cuộn không nổi lên trên nên nghe ở chặng bắt.
    document.addEventListener('scroll', look, true);
    return () => document.removeEventListener('scroll', look, true);
  }, [ids]);

  const go = (id: SectionId) => {
    const el = document.getElementById(domId(id));
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    picked.current = id;
    setOn(id);
    el.scrollIntoView();
  };
  return (
    <nav className="toc" aria-label="Mục lục" ref={box}>
      {items.map((i) => (
        <button key={i.id} type="button" className="toc__item" aria-current={i.id === on ? 'location' : undefined} onClick={() => go(i.id)}>
          <span>{i.text}</span>
          {i.bad > 0 && (
            <small className="num">
              {i.bad}
              <span className="vh"> chỗ phải sửa</span>
            </small>
          )}
        </button>
      ))}
    </nav>
  );
}
