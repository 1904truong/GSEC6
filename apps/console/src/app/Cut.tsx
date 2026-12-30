// Màn hiện khi mở trang mà không hỏi được máy chủ (Spec 13.0 mục 5): chưa biết phiên còn hay hết nên không đưa về đăng nhập; có mạng lại thì tự thử.
import { Button } from '@gsec/ui';
import { useEffect } from 'react';
import { Brand } from './Brand';
import { UI } from './ui';

export function Cut({ onRetry }: { onRetry: () => void }) {
  useEffect(() => {
    window.addEventListener('online', onRetry);
    return () => window.removeEventListener('online', onRetry);
  }, [onRetry]);
  return (
    <main className="auth">
      <Brand />
      <div role="alert">
        <h1>{UI.cut.title}</h1>
        <p className="muted">{UI.cut.lead}</p>
      </div>
      <div className="form">
        <Button surface="desktop" tier="main" variant="pri" onClick={onRetry}>
          {UI.retry}
        </Button>
      </div>
    </main>
  );
}
