// Menu ☰ (Spec 10.4a mục 8): thẻ tên mở Hồ sơ của em, Kết quả của em, Lớp học, Đổi mật khẩu, Báo lỗi, Đăng xuất.
import { Icons } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { Face } from '../app/Face';
import { UI, fill } from '../app/ui';
import { MENU_ITEMS, type SheetName } from './menuItems';
import { SignOutAsk } from './SignOutAsk';

export interface MenuPanelProps {
  /** Họ tên; chưa có thì chỉ hiện tên đăng nhập. */
  name: string | null;
  username: string;
  avatar: string | null;
  invites: number;
  /** Mã bài đang mở mà chưa xong: đăng xuất thì hỏi lại, vì phần chưa nộp sẽ mất. */
  task: string | null;
  onOpen: (sheet: SheetName) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function MenuPanel({ name, username, avatar, invites, task, onOpen, onSignOut, onClose }: MenuPanelProps) {
  const [asking, setAsking] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="menu">
      <div className="menu__back" onClick={onClose} aria-hidden="true" />
      {asking && task !== null ? (
        <SignOutAsk className="menu__box menu__box--ask" task={task} onStay={onClose} onSignOut={onSignOut} />
      ) : (
        <nav className="menu__box" lang="vi" aria-label={UI.menu.title}>
          <button ref={first} type="button" className="menu__item menu__me" aria-label={fill(UI.profile.open, { name: name || username })} onClick={() => onOpen('profile')}>
            <Face name={name || username} src={avatar} />
            <span className="menu__who">
              <span className="menu__name">{name || username}</span>
              {name && <span className="menu__user">{`@${username}`}</span>}
            </span>
            <Icons.ChevronRight size={16} aria-hidden="true" />
          </button>
          <hr className="menu__line" />
          {MENU_ITEMS.map(({ id, label, Icon }) => (
            <button key={id} type="button" className="menu__item" onClick={() => onOpen(id)}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {id === 'classes' && invites > 0 && <span className="menu__count">{invites}</span>}
            </button>
          ))}
          <hr className="menu__line" />
          <button type="button" className="menu__item" onClick={() => (task === null ? onSignOut() : setAsking(true))}>
            <Icons.LogOut size={18} aria-hidden="true" />
            <span>{UI.menu.logout}</span>
          </button>
          <p className="menu__version">{fill(UI.menu.version, { v: version })}</p>
        </nav>
      )}
    </div>
  );
}
