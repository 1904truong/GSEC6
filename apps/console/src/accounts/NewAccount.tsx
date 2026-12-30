// Hộp Tạo tài khoản (Spec 2.2 U2, 13.1 mục 1): mật khẩu tạm sinh ngẫu nhiên, hiện ở hộp riêng sau khi tạo xong.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import type { Api, Role } from '../app/apiClient';
import { Dialog } from '../app/Dialog';
import { Seg } from '../app/Seg';
import { errorText, tempPassword } from '../app/ui';
import { ROLE, ROLES } from './labels';
import { NO_EXTRA, ProfileFields, phoneOk, type Extra } from './ProfileFields';

/** Người dùng phải đổi ngay ở lần đăng nhập đầu, nên học sinh dùng mật khẩu tạm ngắn cho dễ gõ. */
export const newPassword = (role: Role) => tempPassword(role === 'student' ? 10 : 16);

export function NewAccount({ api, onClose, onCreated }: { api: Api; onClose: () => void; onCreated: (username: string, password: string) => void }) {
  const [role, setRole] = useState<Role>('student');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [extra, setExtra] = useState<Extra>(NO_EXTRA);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const phone = extra.phone.trim();
  const badPhone = role === 'student' && phone !== '' && !phoneOk(phone);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const password = newPassword(role);
    const more = role === 'student' ? { ...(phone ? { parentPhone: phone } : {}), zaloConsent: extra.zalo, recordingConsent: extra.recording } : {};
    try {
      await api.createAccount({ role, username: username.trim(), tempPassword: password, ...(role !== 'admin' && fullName.trim() ? { fullName: fullName.trim() } : {}), ...more });
      onCreated(username.trim().toLowerCase(), password);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };
  return (
    <Dialog title="Tạo tài khoản" onClose={onClose}>
      <form className="dlg__form" onSubmit={(e) => void submit(e)}>
        <Seg label="Vai trò" items={ROLES.map((id) => ({ id, text: ROLE[id] }))} value={role} onChange={setRole} />
        {role !== 'admin' && (
          <label className="field">
            <span>{role === 'student' ? 'Họ tên học sinh' : 'Họ tên giáo viên'}</span>
            <input data-first value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
          </label>
        )}
        <label className="field">
          <span>Tên đăng nhập</span>
          <input value={username} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="new-username-hint" onChange={(e) => setUsername(e.target.value)} />
          <small id="new-username-hint">Từ 3 ký tự: chữ không dấu, số, dấu chấm hoặc gạch. Ví dụ: an.nb</small>
        </label>
        {role === 'student' && <ProfileFields value={extra} onChange={setExtra} />}
        {role === 'student' && <p className="muted small">Số điện thoại được mã hóa khi lưu. Chỉ đánh dấu đồng ý khi đã có xác nhận của phụ huynh.</p>}
        <p className="error" role="alert">
          {err ?? (badPhone && phone.length >= 10 ? 'Số điện thoại gồm 10 số, ví dụ 0912345678.' : '')}
        </p>
        <div className="dlg__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Hủy
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || badPhone || username.trim().length < 3}>
            Tạo tài khoản
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
