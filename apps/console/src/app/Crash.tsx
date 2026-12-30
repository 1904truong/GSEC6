// Màn hiện khi trang gặp lỗi không vẽ tiếp được: báo rõ và cho tải lại, thay vì màn hình trắng.
import { Button } from '@gsec/ui';
import { Brand } from './Brand';
import { UI } from './ui';

export function Crash({ onReload = () => location.reload() }: { onReload?: () => void }) {
  return (
    <main className="auth">
      <Brand />
      <div role="alert">
        <h1>{UI.crash.title}</h1>
        <p className="muted">{UI.crash.lead}</p>
      </div>
      <div className="form">
        <Button surface="desktop" tier="main" variant="pri" onClick={onReload}>
          {UI.crash.reload}
        </Button>
      </div>
    </main>
  );
}
