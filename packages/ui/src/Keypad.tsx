// Keypad (Spec 4.1; Bộ tiêu chuẩn A2): 5 ô số + bàn phím là chính, hàng chip Lesson là phụ.
import { Check, Delete, X } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent } from 'react';

export interface LessonChip {
  code: string;
  /** Chữ trên chip (ví dụ "113"). */
  label: string;
  done: boolean;
  /** Bài khớp 3 số cuối đang gõ. */
  match?: boolean;
  /** Bài nên làm tiếp trong Lesson. */
  next?: boolean;
}

export interface KeypadProps {
  value: string;
  onChange: (value: string) => void;
  /** Tên bài khi mã hợp lệ (hiện dưới các ô số). */
  title: string | null;
  canOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  chips: LessonChip[];
  onChip: (code: string) => void;
  labels: { open: string; close: string; delete: string; enter: string; lessons: string; lessonsDone: string; hint: string; bad: string };
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'open'] as const;

export function Keypad({ value, onChange, title, canOpen, onOpen, onClose, chips, onChip, labels }: KeypadProps) {
  const press = (k: string) => {
    if (k === 'del') onChange(value.slice(0, -1));
    else if (value.length < 5) onChange(value + k);
  };
  // Ô nhập ẩn khi keypad mở, nên bàn phím máy tính gõ thẳng vào keypad; đóng thì trả tiêu điểm về nút đã mở.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement;
    box.current?.focus({ preventScroll: true });
    return () => {
      if (back instanceof HTMLButtonElement && document.activeElement === document.body) back.focus({ preventScroll: true });
    };
  }, []);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Escape') onClose();
    else if (e.key === 'Enter' && canOpen && !(e.target as HTMLElement).closest('.g-lessonchip, .g-icon-plain')) onOpen();
    else return;
    e.preventDefault();
  };
  const note = title ?? (canOpen ? '\u00a0' : value.length === 5 ? labels.bad : labels.hint);
  return (
    <div className="g-keypad" role="dialog" aria-label={labels.enter} ref={box} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="g-keypad__top">
        <div className="g-otp g-keypad__boxes" aria-label={labels.enter} role="group">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i === Math.min(value.length, 4) ? 'g-otp__cell g-otp__cell--cur' : 'g-otp__cell'}>
              {value[i] ?? ''}
            </span>
          ))}
        </div>
        <button type="button" className="g-icon-plain" aria-label={labels.close} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className={title ? 'g-keypad__title g-keypad__title--on' : 'g-keypad__title'} aria-live="polite">
        {note}
      </p>
      <div className="g-keypad__keys">
        {KEYS.map((k, i) =>
          k === 'open' ? (
            <button key={i} type="button" className="g-btn g-btn--phone-main g-btn--pri g-keypad__open" disabled={!canOpen} onClick={onOpen}>
              {labels.open}
            </button>
          ) : (
            <button
              key={i}
              type="button"
              className="g-btn g-btn--phone-main g-key"
              aria-label={k === 'del' ? labels.delete : k}
              onClick={() => press(k)}
            >
              {k === 'del' ? <Delete size={20} aria-hidden="true" /> : k}
            </button>
          ),
        )}
      </div>
      {chips.length > 0 && (
        <>
          <hr className="g-divider" />
          <p className="g-lessonhead">
            <b>{labels.lessons}</b>
            <span>{labels.lessonsDone}</span>
          </p>
          <div className="g-lessonchips" role="group" aria-label={labels.lessons}>
            {chips.map((c) => (
              <button
                key={c.code}
                type="button"
                className={['g-lessonchip', c.done ? 'g-lessonchip--done' : '', c.next ? 'g-lessonchip--next' : '', c.match ? 'g-lessonchip--match' : ''].filter(Boolean).join(' ')}
                aria-label={`${c.code}${c.done ? ', done' : c.next ? ', next' : ''}`}
                onClick={() => onChip(c.code)}
              >
                {c.label}
                {c.done && <Check size={12} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
