// Hộp mật khẩu tạm (Spec 13.0 mục 4): máy chủ chỉ giữ bản băm nên đây là lần hiện duy nhất. Hộp chỉ đóng bằng nút; bấm Quay lại hay F5 thì hỏi trước.
import { Button, Icons } from '@gsec/ui';
import { useState } from 'react';
import { Dialog } from '../app/Dialog';
import { useUnsaved, type LeaveGuard } from '../app/useUnsaved';

export function TempPassword({ username, password, guard, onClose }: { username: string; password: string; guard: LeaveGuard; onClose: () => void }) {
  const [note, setNote] = useState('');
  useUnsaved(true, guard, 'Rời trang này là không xem lại được mật khẩu tạm. Vẫn rời trang?');
  const copy = () => {
    navigator.clipboard.writeText(password).then(
      () => setNote('Đã sao chép mật khẩu tạm.'),
      () => setNote('Trình duyệt không cho sao chép. Chọn mật khẩu rồi chép tay.'),
    );
  };
  return (
    <Dialog title="Mật khẩu tạm" locked onClose={onClose}>
      <p>
        Gửi riêng mật khẩu này cho <b>{username}</b>. Lần đăng nhập đầu phải đổi sang mật khẩu mới.
      </p>
      <div className="temppw">
        <code>{password}</code>
        <Button surface="desktop" tier="main" data-first onClick={copy}>
          <Icons.Copy size={16} aria-hidden="true" />
          Sao chép
        </Button>
      </div>
      <p className="warnbox">Đóng hộp này là không xem lại được mật khẩu. Nếu quên, bạn đặt lại mật khẩu mới.</p>
      <p className="muted small" role="status">
        {note}
      </p>
      <div className="dlg__foot">
        <Button surface="desktop" tier="main" variant="pri" onClick={onClose}>
          Tôi đã gửi, đóng lại
        </Button>
      </div>
    </Dialog>
  );
}
