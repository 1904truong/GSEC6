// Hộp sửa hồ sơ một tài khoản: họ tên, SĐT phụ huynh, hai ô đồng ý. SĐT cũ không hiện ra, chỉ có 3 số cuối.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import type { Account, Profile } from '../app/apiClient';
import { Dialog } from '../app/Dialog';
import { errorText } from '../app/ui';
import { ProfileFields, phoneOk, type Extra } from './ProfileFields';

export function EditProfile({ account, onSave, onClose }: { account: Account; onSave: (p: Profile) => Promise<void>; onClose: () => void }) {
  const student = account.role === 'student';
  const [fullName, setFullName] = useState(account.fullName ?? '');
  const [extra, setExtra] = useState<Extra>({ phone: '', zalo: account.zaloConsentAt !== null, recording: account.recordingConsentAt !== null });
  const [clear, setClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const phone = extra.phone.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const parentPhone = clear ? { parentPhone: null } : phone ? { parentPhone: phone } : {};
    try {
      await onSave({ fullName: fullName.trim(), ...(student ? parentPhone : {}), zaloConsent: student && extra.zalo, recordingConsent: student && extra.recording });
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };

  return (
    <Dialog title={`Hồ sơ ${account.username}`} onClose={onClose}>
      <form className="dlg__form" onSubmit={(e) => void submit(e)}>
        <label className="field">
          <span>Họ tên</span>
          <input data-first value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
        </label>
        {student && <ProfileFields value={extra} onChange={setExtra} {...(account.phoneEnd ? { phoneHint: `Đang lưu: …${account.phoneEnd}` } : {})} />}
        {student && account.phoneEnd && (
          <label className="check">
            <input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} />
            Xóa số đang lưu
          </label>
        )}
        <p className="muted small">
          {student
            ? 'Bỏ đánh dấu lưu ghi âm thì giáo viên không nghe được nữa và các bản đã lưu bị xóa hẳn trong khoảng một giờ. Bỏ đánh dấu nhận tin Zalo thì tin đang chờ bị hủy.'
            : 'Học sinh thấy tên này ở thẻ lớp học.'}
        </p>
        <p className="error" role="alert">
          {err ?? ''}
        </p>
        <div className="dlg__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Hủy
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !fullName.trim() || (student && !clear && phone !== '' && !phoneOk(phone))}>
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
