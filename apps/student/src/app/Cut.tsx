// Màn hiện khi mở App mà không hỏi được máy chủ: chưa biết phiên còn hay hết nên không đưa về đăng nhập; có mạng lại thì App tự thử.
import { Avatar, Button } from '@gsec/ui';
import { useEffect } from 'react';
import { UI } from './ui';

export function Cut({ onRetry }: { onRetry: () => void }) {
  useEffect(() => {
    window.addEventListener('online', onRetry);
    return () => window.removeEventListener('online', onRetry);
  }, [onRetry]);
  return (
    <main className="auth" lang="vi">
      <div className="auth__brand">
        <Avatar who="coach" />
        <span>{UI.appName}</span>
      </div>
      <div role="alert">
        <h1 className="auth__title">{UI.cut.title}</h1>
        <p className="auth__lead">{UI.cut.lead}</p>
      </div>
      <div className="auth__form">
        <Button surface="phone" tier="main" variant="pri" onClick={onRetry}>
          {UI.cut.retry}
        </Button>
      </div>
    </main>
  );
}
