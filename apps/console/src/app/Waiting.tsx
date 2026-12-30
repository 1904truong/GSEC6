// Chỗ của dữ liệu chưa có: đang tải, hoặc lỗi kèm nút Thử lại. Có dữ liệu rồi thì không hiện gì.
import { Button } from '@gsec/ui';
import { UI } from './ui';
import type { Loaded } from './useLoad';

export function Waiting({ load }: { load: Loaded<unknown> }) {
  if (load.error) {
    return (
      <div className="empty" role="alert">
        <p>{load.error}</p>
        <Button surface="desktop" tier="main" onClick={load.reload}>
          {UI.retry}
        </Button>
      </div>
    );
  }
  return load.data === null ? <p className="empty">{UI.loading}</p> : null;
}
