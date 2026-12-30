// Cột trái trên máy tính và iPad ngang (Spec 5.1): logo, tiến độ từng Lesson, Kết quả và Lớp học; sát đáy là Đổi mật khẩu, Báo lỗi kèm số bản, rồi thẻ tên mở Hồ sơ của em, có nút Đăng xuất.
import type { TaskList } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import logo from '@gsec/ui/pinta-logo.png';
import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { Face } from '../app/Face';
import { prefs } from '../app/prefs';
import { UI, fill } from '../app/ui';
import { startUnit } from '../report/ResultsScreen';
import { MENU_ITEMS, type SheetName } from './menuItems';
import { SignOutAsk } from './SignOutAsk';

/** Số mã đã xong của từng Lesson trong Unit đang học, đếm như dòng tiêu đề ở keypad. */
export function lessonProgress(list: TaskList): { lesson: number; done: number; total: number }[] {
  const unit = startUnit(list);
  const tasks = list.tasks.filter((x) => x.unit === unit);
  return [...new Set(tasks.map((x) => x.lesson))]
    .sort((a, b) => a - b)
    .map((lesson) => {
      const own = tasks.filter((x) => x.lesson === lesson);
      return { lesson, done: own.filter((x) => x.done).length, total: own.length };
    });
}

/** Tên Admin đã đặt cho một Lesson của Unit đang học; chưa đặt thì null. */
export function lessonName(list: TaskList, lesson: number): string | null {
  const unit = startUnit(list);
  return list.lessonTitles?.find((x) => x.unit === unit && x.lesson === lesson)?.title ?? null;
}

/** Khóa nhớ chiều cao phần Lesson; chưa từng tải thì lấy cỡ một Unit có 8 Lesson. */
const HEIGHT = 'side.height';
const FIRST_HEIGHT = 308;

const countClass = (done: number, total: number) => (done === total ? 'side__count side__count--done' : 'side__count');

/** Các mục đi cùng việc học, nằm ngay dưới danh sách Lesson; các mục còn lại ở sát đáy. */
const STUDY: SheetName[] = ['results', 'classes'];

/** Vòng tiến độ của một Lesson, to bằng icon để chữ thẳng hàng với các mục khác. */
function Ring({ done, total }: { done: number; total: number }) {
  if (done === total) return <Icons.CircleCheck size={18} className="ring ring--done" aria-hidden="true" />;
  return (
    <svg className="ring" width={18} height={18} viewBox="0 0 18 18" aria-hidden="true">
      <circle className="ring__track" cx="9" cy="9" r="7" />
      {done > 0 && <circle className="ring__fill" cx="9" cy="9" r="7" pathLength={total} strokeDasharray={`${done} ${total}`} transform="rotate(-90 9 9)" />}
    </svg>
  );
}

export interface SidebarProps {
  /** Họ tên; chưa có thì chỉ hiện tên đăng nhập. */
  name: string | null;
  username: string;
  avatar: string | null;
  list: TaskList | null;
  /** Lần tải danh sách bài gần nhất bị hỏng. */
  failed: boolean;
  onRetry: () => void;
  invites: number;
  /** Mã bài đang mở mà chưa xong. */
  task: string | null;
  /** Màn đang phủ lên khung chat. */
  sheet: SheetName | null;
  /** Mở keypad ở Lesson này: mọi đường vào bài đều qua keypad (Spec D4). */
  onLesson: (lesson: number) => void;
  onOpen: (sheet: SheetName) => void;
  onSignOut: () => void;
}

export function Sidebar({ name, username, avatar, list, failed, onRetry, invites, task, sheet, onLesson, onOpen, onSignOut }: SidebarProps) {
  const [asking, setAsking] = useState(false);
  const signOut = useRef<HTMLButtonElement>(null);
  const unitBox = useRef<HTMLElement>(null);
  // Nhớ chiều cao phần Lesson: lần mở sau giữ sẵn chỗ, các mục bên dưới không nhảy khi danh sách hiện ra.
  useEffect(() => {
    const h = unitBox.current?.offsetHeight;
    if (h) prefs.set(HEIGHT, String(h));
  }, [list]);
  const stay = () => {
    setAsking(false);
    signOut.current?.focus();
  };
  // Đang mở một màn phủ thì chỉ mục của màn đó sáng; hộp hồ sơ nổi trên bài nên Lesson vẫn sáng.
  const doing = task === null || (sheet !== null && sheet !== 'profile') ? null : Number(task[3]);
  const lessons = list ? lessonProgress(list).map((x) => ({ ...x, name: lessonName(list, x.lesson) })) : [];
  const all = { done: lessons.reduce((n, x) => n + x.done, 0), total: lessons.reduce((n, x) => n + x.total, 0) };
  const item = ({ id, label, Icon }: (typeof MENU_ITEMS)[number]) => (
    <button key={id} type="button" className={id === sheet ? 'side__item side__item--on' : 'side__item'} aria-current={id === sheet ? 'page' : undefined} onClick={() => onOpen(id)}>
      <Icon size={18} aria-hidden="true" />
      <span>{label}</span>
      {id === 'classes' && invites > 0 && <span className="menu__count">{invites}</span>}
    </button>
  );
  return (
    <aside className="side" lang="vi" aria-label={UI.side.title}>
      <div className="side__brand">
        <img src={logo} alt="" width={480} height={465} />
        <p>Pinta English</p>
      </div>
      <div className="side__scroll">
        {list === null && !failed && <div style={{ height: Number(prefs.get(HEIGHT)) || FIRST_HEIGHT }} aria-hidden="true" />}
        {list === null && failed && (
          <div className="side__fail" role="status">
            <p>{UI.side.failed}</p>
            <Button surface="phone" tier="secondary" onClick={onRetry}>
              {UI.side.retry}
            </Button>
          </div>
        )}
        {list && list.tasks.length > 0 && (
          <section ref={unitBox} aria-labelledby="side-unit">
            <h2 id="side-unit" className="side__head">
              <span className="side__unit">Unit {startUnit(list)}</span>
              {list.unitName && startUnit(list) === list.unit && <span lang="en">{list.unitName}</span>}
              <span className={countClass(all.done, all.total)}>{`${all.done}/${all.total}`}</span>
            </h2>
            <ul className="side__list">
              {lessons.map((x) => (
                <li key={x.lesson}>
                  <button
                    type="button"
                    className={['side__item side__item--lesson', x.name && 'side__item--two', x.lesson === doing && 'side__item--on'].filter(Boolean).join(' ')}
                    title={x.name ?? undefined}
                    aria-label={fill(UI.side.lesson, { lesson: x.name ? `${x.lesson}: ${x.name}` : x.lesson, done: x.done, total: x.total })}
                    onClick={() => onLesson(x.lesson)}
                  >
                    <Ring done={x.done} total={x.total} />
                    <span className="side__lesson">
                      <span>Lesson {x.lesson}</span>
                      {x.name && (
                        <span className="side__title" lang="en">
                          {x.name}
                        </span>
                      )}
                    </span>
                    <span className={countClass(x.done, x.total)}>{`${x.done}/${x.total}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <nav className="side__nav" aria-label={UI.menu.title}>
          {MENU_ITEMS.filter((x) => STUDY.includes(x.id)).map(item)}
        </nav>
      </div>
      <nav className="side__low" aria-label={UI.side.more}>
        {MENU_ITEMS.filter((x) => !STUDY.includes(x.id)).map(item)}
        <span className="side__version">{fill(UI.menu.version, { v: version })}</span>
      </nav>
      {asking && task !== null && <SignOutAsk className="side__ask" task={task} onStay={stay} onSignOut={onSignOut} />}
      <div className="side__foot">
        <button
          type="button"
          className="side__me"
          aria-label={fill(UI.profile.open, { name: name || username })}
          aria-haspopup="dialog"
          onClick={() => onOpen('profile')}
        >
          <Face name={name || username} src={avatar} />
          <span className="menu__who">
            <span className="menu__name">{name || username}</span>
            {name && <span className="menu__user">{`@${username}`}</span>}
          </span>
        </button>
        <button
          ref={signOut}
          type="button"
          className="g-btn g-btn--phone-secondary g-btn--round g-btn--ghost"
          aria-label={UI.menu.logout}
          title={UI.menu.logout}
          onClick={() => (task === null ? onSignOut() : setAsking(true))}
        >
          <Icons.LogOut size={16} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
