// Header (Spec 4.1): tên Coach, dòng trạng thái (đang làm bài thì là mã và tên bài; màn rộng là một viên có avatar) và nút ☰ 44px ở góc phải; màn rộng có cột trái nên góc đó là nút Enter code.
import { Avatar, Icons } from '@gsec/ui';
import type { Ref } from 'react';
import { UI } from '../app/ui';

export interface HeaderProps {
  status: string;
  /** Bài đang làm; không có thì hiện `status`. */
  task: { code: string; title: string } | null;
  /** Màn rộng: các mục của menu đã nằm ở cột trái, góc phải là nút mở keypad. */
  noMenu: boolean;
  keypadLabel: string;
  onKeypad: () => void;
  menuOpen: boolean;
  /** Có lời mời vào lớp đang chờ: nút ☰ hiện chấm báo (Spec 10.4a mục 7). */
  invited: boolean;
  onMenu: () => void;
  /** Trả tiêu điểm về nút ☰ khi đóng menu hoặc màn Lớp học. */
  menuRef: Ref<HTMLButtonElement>;
}

export function Header({ status, task, noMenu, keypadLabel, onKeypad, menuOpen, invited, onMenu, menuRef }: HeaderProps) {
  const menuLabel = invited ? UI.menu.withInvite : UI.menu.title;
  return (
    <header className="top">
      <div className="top__coach">
        <Avatar who="coach" />
        <div className="meta">
          <h1>Coach</h1>
          {/* Không đặt role="status": khung chat đã đọc mã và tên bài lúc mở. */}
          <p className={task ? 'meta__task' : undefined}>{task ? `${task.code} · ${task.title}` : status}</p>
        </div>
      </div>
      {noMenu ? (
        <button type="button" className="g-btn g-btn--phone-main top__enter" onClick={onKeypad}>
          {keypadLabel}
          <Icons.Keypad size={16} aria-hidden="true" />
        </button>
      ) : (
        <button ref={menuRef} type="button" className="g-btn g-btn--phone-main g-btn--round top__menu" aria-label={menuLabel} title={UI.menu.title} aria-expanded={menuOpen} onClick={onMenu}>
          <Icons.Menu size={20} aria-hidden="true" />
          {invited && <span className="top__dot" aria-hidden="true" />}
        </button>
      )}
    </header>
  );
}
