// Câu báo kết quả nổi ở góc màn hình (Spec 13.0 mục 5): câu mới thay câu cũ, tự tắt sau vài giây; câu báo lỗi ở lại lâu hơn.
import { IconButton, Icons } from '@gsec/ui';
import { createContext, useContext, useEffect } from 'react';
import type { Msg } from './Message';

export const TOAST_MS = { ok: 4000, err: 10_000 } as const;

const ToastContext = createContext<(msg: Msg) => void>(() => undefined);
export const ToastProvider = ToastContext.Provider;
export const useToast = () => useContext(ToastContext);

/** Khung luôn có mặt để máy đọc màn hình đọc được câu mới. */
export function Toast({ msg, onClose }: { msg: Msg | null; onClose: () => void }) {
  useEffect(() => {
    if (!msg) return undefined;
    const t = setTimeout(onClose, TOAST_MS[msg.kind]);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  return (
    <div className="toasts" aria-live="polite">
      {msg && (
        <div className={`toast toast--${msg.kind}`}>
          {msg.kind === 'ok' ? <Icons.CircleCheck size={18} aria-hidden="true" /> : <Icons.Info size={18} aria-hidden="true" />}
          <p>{msg.text}</p>
          <IconButton surface="desktop" tier="sm" variant="ghost" label="Đóng câu báo" onClick={onClose}>
            <Icons.X size={16} />
          </IconButton>
        </div>
      )}
    </div>
  );
}
