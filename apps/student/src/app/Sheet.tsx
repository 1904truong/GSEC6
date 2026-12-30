// Màn tiếng Việt phủ lên khung chat (Kết quả của em, Lớp học, Đổi mật khẩu, Báo lỗi): nút quay lại nhận tiêu điểm khi mở, bài đang làm vẫn giữ bên dưới.
import { Icons } from '@gsec/ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { UI } from './ui';
import { useWide } from './useWide';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const back = useRef<HTMLButtonElement>(null);
  // Màn rộng: cột trái bên cạnh vẫn bấm được nên màn này không khóa phần còn lại.
  const wide = useWide();
  useEffect(() => back.current?.focus(), []);
  return (
    <div className="sheet" role="dialog" aria-modal={wide ? undefined : true} aria-label={title} lang="vi">
      <header className="sheet__top">
        <button ref={back} type="button" className="g-btn g-btn--phone-main g-btn--round" aria-label={UI.back} title={UI.back} onClick={onClose}>
          <Icons.ChevronLeft size={20} aria-hidden="true" />
        </button>
        <h2>{title}</h2>
      </header>
      <div className="sheet__body">{children}</div>
    </div>
  );
}
