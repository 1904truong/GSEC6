// Hộp Mời học sinh theo tên đăng nhập (Spec 10.4a mục 2, 4): em phải bấm Chấp nhận thì mới vào lớp.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { Dialog } from '../app/Dialog';
import { errorText } from '../app/ui';

/** Lỗi báo ngay trong hộp, vì câu báo ở góc nằm sau lớp phủ. */
export function Invite({ onSend, onClose }: { onSend: (username: string) => Promise<void>; onClose: () => void }) {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await onSend(username.trim());
      onClose();
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };
  return (
    <Dialog title="Mời học sinh" onClose={onClose}>
      <form className="dlg__form" onSubmit={(e) => void submit(e)}>
        <p className="muted small">Gửi mã lớp cho cả lớp là nhanh nhất. Mời riêng khi em đó đã có tên đăng nhập; em phải bấm Chấp nhận thì mới vào lớp.</p>
        <label className="field">
          <span>Tên đăng nhập của học sinh</span>
          <input data-first value={username} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <p className="error" role="alert">
          {err ?? ''}
        </p>
        <div className="dlg__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Hủy
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || username.trim().length < 3}>
            Gửi lời mời
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
