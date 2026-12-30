// Màn "Đổi mật khẩu" trong menu ☰ (Spec 10.4a mục 8): tự đổi bất cứ lúc nào, phải nhập mật khẩu hiện tại; máy khác bị đăng xuất.
import type { Me } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { Sheet } from '../app/Sheet';
import { UI, fill } from '../app/ui';
import { MIN_STAFF_PASSWORD, MIN_STUDENT_PASSWORD, changeError, checkNew } from './ChangePassword';
import { Field, FormError } from './fields';

export interface PasswordScreenProps {
  api: Pick<Api, 'changePassword'>;
  role: Me['role'];
  onClose: () => void;
  onExpired: () => void;
}

export function PasswordScreen({ api, role, onClose, onExpired }: PasswordScreenProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Admin học thử cũng vào được màn này nên quy tắc theo vai trò (ADR 0003).
  const min = role === 'student' ? MIN_STUDENT_PASSWORD : MIN_STAFF_PASSWORD;
  const T = { ...UI.password, short: fill(UI.password.short, { min }) };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setSaved(false);
    const local = checkNew(current, next, again, T, min);
    setErr(local);
    if (local) return;
    setBusy(true);
    try {
      await api.changePassword(current, next);
      setCurrent('');
      setNext('');
      setAgain('');
      setSaved(true);
    } catch (x) {
      // 401 có hai nghĩa: hết phiên, hoặc sai mật khẩu hiện tại.
      if (x instanceof ApiError && x.code === 'unauthenticated') onExpired();
      else setErr(changeError(x, T));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title={T.title} onClose={onClose}>
      <form className="auth__form" onSubmit={(e) => void submit(e)} noValidate>
        <Field label={T.current} value={current} onChange={setCurrent} type="password" autoComplete="current-password" eye={T} />
        <Field label={T.next} value={next} onChange={setNext} type="password" autoComplete="new-password" eye={T} />
        <p className="auth__rule">{fill(T.rule, { min })}</p>
        <Field label={T.again} value={again} onChange={setAgain} type="password" autoComplete="new-password" eye={T} />
        <FormError text={err} />
        <Button surface="phone" tier="main" variant="pri" type="submit" disabled={busy || !current || !next || !again}>
          {busy ? T.busy : T.submit}
        </Button>
      </form>
      <p className="sheet__msg sheet__msg--ok" role="status">
        {saved ? T.done : null}
      </p>
      <p className="sheet__help">{T.forgot}</p>
    </Sheet>
  );
}
