// Hộp nổi dùng chung (Spec 13.0 mục 4): tạo, sửa và câu hỏi trước việc khó hoàn tác. `showModal` lo việc giữ tiêu điểm trong hộp và phím Esc.
import { Button, IconButton, Icons } from '@gsec/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  /** Hộp chỉ đóng bằng nút trong hộp: Esc không có tác dụng. */
  locked?: boolean;
  children: ReactNode;
}

/** Ô có `data-first` nhận tiêu điểm khi mở. */
export function Dialog({ title, onClose, locked = false, children }: Props) {
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const from = document.activeElement;
    if (box.current && !box.current.open) box.current.showModal();
    box.current?.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => {
      if (from instanceof HTMLElement && from.isConnected) from.focus();
    };
  }, []);
  return (
    <dialog
      ref={box}
      className="dlg"
      aria-labelledby={id}
      closedby={locked ? 'none' : 'closerequest'}
      onCancel={(e) => locked && e.preventDefault()}
      // Trình duyệt vẫn đóng được hộp khóa (bấm Esc nhiều lần) thì mở lại.
      onClose={() => (locked ? box.current?.showModal() : onClose())}
    >
      <div className="dlg__head">
        <h2 id={id}>{title}</h2>
        <IconButton surface="desktop" tier="main" variant="ghost" label="Đóng" onClick={onClose}>
          <Icons.X size={18} />
        </IconButton>
      </div>
      <div className="dlg__body">{children}</div>
    </dialog>
  );
}

/** Câu hỏi trước việc khó hoàn tác. `onOk` tự báo lỗi; xong hay lỗi thì hộp cũng đóng. */
export function Confirm({ title, ok, bad = false, onOk, onClose, children }: { title: string; ok: string; bad?: boolean; onOk: () => Promise<unknown>; onClose: () => void; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    await onOk();
    onClose();
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className="dlg__foot">
        <Button surface="desktop" tier="main" data-first onClick={onClose}>
          Hủy
        </Button>
        <Button surface="desktop" tier="main" variant={bad ? 'danger' : 'pri'} disabled={busy} onClick={() => void run()}>
          {ok}
        </Button>
      </div>
    </Dialog>
  );
}
