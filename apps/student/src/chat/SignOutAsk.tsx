// Hỏi lại khi đăng xuất lúc đang mở một bài chưa xong (Spec 10.4a mục 8): phần chưa nộp sẽ mất.
import { useId } from 'react';
import { UI, fill } from '../app/ui';

export interface SignOutAskProps {
  className: string;
  /** Mã bài đang mở. */
  task: string;
  onStay: () => void;
  onSignOut: () => void;
}

export function SignOutAsk({ className, task, onStay, onSignOut }: SignOutAskProps) {
  const id = useId();
  return (
    <div className={className} role="alertdialog" lang="vi" aria-label={UI.menu.logout} aria-describedby={id}>
      <p id={id} className="menu__ask">
        {fill(UI.menu.logoutAsk, { code: task })}
      </p>
      <div className="menu__row">
        <button type="button" className="g-btn g-btn--phone-main g-btn--pri" autoFocus onClick={onStay}>
          {UI.menu.stay}
        </button>
        <button type="button" className="g-btn g-btn--phone-main" onClick={onSignOut}>
          {UI.menu.logout}
        </button>
      </div>
    </div>
  );
}
