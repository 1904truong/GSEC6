// App học sinh: kiểm phiên → đăng nhập → đổi mật khẩu (nếu bắt buộc) → chat.
import type { Me } from '@gsec/content';
import { useCallback, useEffect, useState } from 'react';
import { Chat } from '../chat/Chat';
import { ChangePassword } from '../session/ChangePassword';
import { Login } from '../session/Login';
import { ApiError, api as realApi, type Api } from './apiClient';
import { setChatTexts } from './chatTexts';
import { consolePath } from './consolePath';
import { Cut } from './Cut';

export type Session = { kind: 'loading' } | { kind: 'cut' } | { kind: 'out' } | { kind: 'in'; me: Me };

/** Tốc độ audio giả lập: `?audio=fast` (chỉ dùng khi thử, e2e). */
function audioRate(): number {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('audio') === 'fast' ? 40 : 1;
}

export function App({ api = realApi }: { api?: Api }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });
  const [tries, setTries] = useState(0);
  const enter = useCallback((me: Me) => {
    setChatTexts(me.chatTexts);
    setSession({ kind: 'in', me });
  }, []);
  useEffect(() => {
    api
      .me()
      // Giáo viên không dùng app học sinh; Admin còn phiên thì vẫn vào được để làm thử bài.
      .then((me) => (consolePath && me.role === 'teacher' ? location.replace(consolePath) : enter(me)))
      // Chỉ 401 mới là hết phiên; mất mạng hay máy chủ lỗi thì cho thử lại.
      .catch((e: unknown) => setSession({ kind: e instanceof ApiError && e.status === 401 ? 'out' : 'cut' }));
  }, [api, enter, tries]);
  const retry = useCallback(() => {
    setSession({ kind: 'loading' });
    setTries((n) => n + 1);
  }, []);
  const signOut = useCallback(() => {
    api
      .logout()
      .catch(() => undefined)
      .finally(() => setSession({ kind: 'out' }));
  }, [api]);
  const expired = useCallback(() => setSession({ kind: 'out' }), []);

  if (session.kind === 'loading') return <div className="frame" aria-busy="true" />;
  if (session.kind === 'cut') return <Cut onRetry={retry} />;
  if (session.kind === 'out') return <Login api={api} onIn={enter} />;
  if (session.me.mustChangePassword) return <ChangePassword api={api} onDone={enter} />;
  return <Chat api={api} me={session.me} onMe={enter} onSignOut={signOut} onExpired={expired} audioRate={audioRate()} />;
}
