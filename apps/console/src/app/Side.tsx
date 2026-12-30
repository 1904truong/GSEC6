// Cột trái (Spec 13.0 mục 2): logo, các mục theo nhóm (giáo viên thì liệt kê thẳng lớp của mình), số bản, thẻ tên với nút Đăng xuất.
// iPad dọc thu còn icon; điện thoại là ngăn kéo mở từ nút ☰.
import type { ClassListItem, Me } from '@gsec/content';
import { IconButton, Icons } from '@gsec/ui';
import logo from '@gsec/ui/pinta-logo.png';
import { useEffect, useRef, type ReactNode } from 'react';
import { version } from '../../package.json';
import { shortName } from '../classes/labels';
import { Face } from './Face';
import { Link } from './Link';
import { sectionOf, sectionRoute, type Route, type Section } from './route';
import { UI, fill } from './ui';

const ICONS: Record<Section, typeof Icons.Users> = {
  classes: Icons.Users,
  tasks: Icons.Library,
  forms: Icons.Blocks,
  extras: Icons.Layers,
  accounts: Icons.UserCog,
  settings: Icons.Settings,
  monitor: Icons.Activity,
};
const GROUPS: readonly [string, readonly Section[]][] = [
  [UI.groups.teach, ['classes']],
  [UI.groups.content, ['tasks', 'forms', 'extras']],
  [UI.groups.admin, ['accounts', 'settings', 'monitor']],
];

export interface SideProps {
  me: Me;
  at: Route;
  /** Lớp của giáo viên; Admin không liệt kê lớp ở đây. */
  classes: ClassListItem[];
  /** Số báo lỗi chưa xử lý. */
  problems: number;
  /** Ngăn kéo trên điện thoại đang mở. */
  open: boolean;
  onClose: () => void;
  onAdd: () => void;
  onSignOut: () => void;
}

function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="side__group" role="group" aria-label={name}>
      <p className="side__head" aria-hidden="true">
        {name}
      </p>
      {children}
    </div>
  );
}

export function Side({ me, at, classes, problems, open, onClose, onAdd, onSignOut }: SideProps) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const from = document.activeElement;
    box.current?.querySelector<HTMLElement>('nav a, nav button')?.focus();
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      if (from instanceof HTMLElement && from.isConnected) from.focus();
    };
  }, [open, onClose]);

  const section = sectionOf(at);
  const name = me.displayName ?? me.username;
  const item = (s: Section) => {
    const Icon = ICONS[s];
    return (
      <Link key={s} className="nav" to={sectionRoute(s)} title={UI.nav[s]} aria-current={section === s ? 'page' : undefined}>
        <Icon size={18} aria-hidden="true" />
        <span className="nav__text">{UI.nav[s]}</span>
        {s === 'monitor' && problems > 0 && (
          <b className="badge">
            {problems > 99 ? '99+' : problems}
            <span className="vh"> báo lỗi chưa xử lý</span>
          </b>
        )}
      </Link>
    );
  };

  return (
    <>
      {open && <div className="veil" onClick={onClose} />}
      <aside ref={box} className={open ? 'side side--open' : 'side'}>
        <div className="side__brand">
          <img src={logo} alt="" />
          <p>
            {UI.brand}
            <small>{UI.brandSub}</small>
          </p>
        </div>
        {/* Bấm mục nào thì ngăn kéo cũng đóng. */}
        <nav className="side__scroll" aria-label="Menu" onClick={onClose}>
          {me.role === 'admin' ? (
            GROUPS.map(([label, items]) => (
              <Group key={label} name={label}>
                {items.map(item)}
              </Group>
            ))
          ) : (
            <Group name={UI.myClasses}>
              {classes.map((k) => {
                const on = (at.page === 'class' || at.page === 'student') && at.id === k.id;
                return (
                  <Link key={k.id} className="nav" to={{ page: 'class', id: k.id, tab: 'progress', unit: null }} title={k.name} aria-current={on ? 'page' : undefined}>
                    <Icons.Users className="nav__icon" size={18} aria-hidden="true" />
                    <span className="nav__short" aria-hidden="true">
                      {shortName(k.name)}
                    </span>
                    <span className="nav__text">{k.name}</span>
                    <small className="num">{k.students} em</small>
                  </Link>
                );
              })}
              <button type="button" className="nav" title={UI.newClass} onClick={onAdd}>
                <Icons.Plus size={18} aria-hidden="true" />
                <span className="nav__text">{UI.newClass}</span>
              </button>
            </Group>
          )}
        </nav>
        <p className="side__version">{fill(UI.version, { v: version })}</p>
        <div className="side__me">
          <Face name={name} />
          <p>
            {name}
            <small>{me.role === 'admin' ? 'Admin' : 'Giáo viên'}</small>
          </p>
          <IconButton surface="desktop" tier="sm" variant="ghost" label={UI.signOut} onClick={onSignOut}>
            <Icons.LogOut size={16} />
          </IconButton>
        </div>
      </aside>
    </>
  );
}
