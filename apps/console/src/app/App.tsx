// Console: kiểm phiên → đăng nhập (+ TOTP) → đổi mật khẩu (nếu bắt buộc) → bật TOTP (Admin ngoài dev) → khung quản lý.
import type { Me } from '@gsec/content';
import { useCallback, useEffect, useState } from 'react';
import { ChangePassword, Login, TotpSetup } from '../session/Auth';
import { ApiError, api as realApi, type Api } from './apiClient';
import { Cut } from './Cut';
import { studentPath } from './studentPath';
import { UI } from './ui';
import { Workspace } from './Workspace';

type Session = { kind: 'loading' } | { kind: 'out' } | { kind: 'cut' } | { kind: 'in'; me: Me };

export function App({ api = realApi }: { api?: Api }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });
  const [tries, setTries] = useState(0);
  // Chỉ 401 mới là hết phiên; mất mạng hay máy chủ lỗi thì chưa biết, nên không bắt đăng nhập lại.
  useEffect(() => {
    api
      .me()
      .then((me) => setSession(me.role === 'student' ? { kind: 'out' } : { kind: 'in', me }))
      .catch((e: unknown) => setSession({ kind: e instanceof ApiError && e.status === 401 ? 'out' : 'cut' }));
  }, [api, tries]);
  const retry = useCallback(() => setTries((n) => n + 1), []);
  const signOut = useCallback(() => {
    api
      .logout()
      .catch(() => undefined)
      .finally(() => {
        // Người đăng nhập sau vào trang mở đầu của họ, không phải trang người trước đang xem.
        history.replaceState(null, '', '#/');
        if (studentPath) location.assign(studentPath);
        else setSession({ kind: 'out' });
      });
  }, [api]);

  if (session.kind === 'loading') return <p className="empty">{UI.loading}</p>;
  if (session.kind === 'cut') return <Cut onRetry={retry} />;
  if (session.kind === 'out') return <Login api={api} onIn={(me) => setSession({ kind: 'in', me })} />;
  const me = session.me;
  if (me.role === 'student') return <Login api={api} onIn={(m) => setSession({ kind: 'in', me: m })} />;
  if (me.mustChangePassword) return <ChangePassword api={api} onDone={(m) => setSession({ kind: 'in', me: m })} />;
  if (me.totpRequired) return <TotpSetup api={api} onDone={() => setSession({ kind: 'in', me: { ...me, totpRequired: false } })} />;
  return <Workspace api={api} me={me} onSignOut={signOut} />;
}
