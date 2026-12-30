// Khung sau khi đăng nhập (Spec 13.0): cột trái, trang đang mở theo địa chỉ, câu báo kết quả ở góc.
import type { Me } from '@gsec/content';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Accounts } from '../accounts/Accounts';
import { ClassList } from '../classes/ClassList';
import { ClassPage } from '../classes/ClassPage';
import { NewClass } from '../classes/NewClass';
import { StudentPage } from '../classes/StudentPage';
import { ExtrasPage } from '../extras/ExtrasPage';
import { FormsPage } from '../forms/FormsPage';
import { MonitorPage } from '../monitor/MonitorPage';
import { SettingsPage } from '../settings/SettingsPage';
import { Tasks } from '../tasks/Tasks';
import type { Api } from './apiClient';
import type { Msg } from './Message';
import { MenuButton, MenuProvider } from './PageHead';
import { prefs } from './prefs';
import { NavProvider, asSection, sectionOf, sectionRoute, useRoute, type Route } from './route';
import { Side } from './Side';
import { Toast, ToastProvider } from './Toast';
import { UI } from './ui';
import { useLoad } from './useLoad';
import { useRail } from './useRail';

const LAST = 'last';

/** Trang được mở theo vai trò: Admin về trang mở gần nhất (lần đầu là Kho Task); giáo viên chỉ có phần Lớp học. */
export function placeFor(route: Route, admin: boolean): Route {
  if (!admin) return sectionOf(route) === 'classes' && route.page !== 'home' ? route : { page: 'classes' };
  return route.page === 'home' ? sectionRoute(asSection(prefs.get(LAST)) ?? 'tasks') : route;
}

/** Các trang làm lại ở đợt sau: giữ nguyên bên trong, chỉ thêm nút ☰ trên điện thoại. */
function Plain({ children }: { children: ReactNode }) {
  return (
    <div className="plain">
      <MenuButton />
      {children}
    </div>
  );
}

export function Workspace({ api, me, onSignOut }: { api: Api; me: Me; onSignOut: () => void }) {
  const admin = me.role === 'admin';
  // Trang đang có phần chưa lưu đặt hàm hỏi vào đây.
  const guard = useRef<(() => boolean) | null>(null);
  const { route, nav } = useRoute(guard);
  const at = placeFor(route, admin);
  const section = sectionOf(at);
  const main = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [problems, setProblems] = useState(0);
  const openMenu = useCallback(() => setMenu(true), []);
  const closeMenu = useCallback(() => setMenu(false), []);
  const closeMsg = useCallback(() => setMsg(null), []);

  // Giáo viên cần danh sách lớp ở mọi trang (cột trái); Admin chỉ cần khi mở trang Lớp học. Vào lại trang danh sách là tải lại.
  const onList = at.page === 'classes';
  const classes = useLoad(useCallback(() => (onList || !admin ? api.classes() : Promise.resolve(null)), [api, admin, onList]), at.page === 'class' ? `${at.id}/${at.tab}` : at.page);
  const mine = admin ? [] : (classes.data?.classes ?? []);
  // Giáo viên chỉ có một lớp thì mở luôn lớp đó.
  const single = onList && mine.length === 1 ? mine[0] : undefined;
  const target: Route = single ? { page: 'class', id: single.id, tab: 'progress', unit: null } : at;
  // Địa chỉ trên trình duyệt luôn là trang đang xem, để F5 về đúng chỗ.
  useEffect(() => {
    if (target !== route) nav.jump(target, true);
  });

  const place = `${at.page}/${'id' in at ? at.id : ''}/${at.page === 'tasks' ? (at.task ?? '') : ''}/${at.page === 'student' ? at.studentId : ''}`;
  useEffect(() => {
    if (main.current) main.current.scrollTop = 0;
  }, [place]);
  useEffect(() => {
    document.title = `${admin || section !== 'classes' ? UI.nav[section] : UI.myClasses} · ${UI.title}`;
    if (admin) prefs.set(LAST, section);
  }, [admin, section]);

  // Đếm lại khi vào và khi rời Giám sát; không đếm được thì thôi, trang Giám sát tự báo lỗi.
  const watching = section === 'monitor';
  useEffect(() => {
    if (!admin) return undefined;
    let live = true;
    api
      .monitor()
      .then((m) => live && setProblems(m.problems))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [api, admin, watching]);

  const openTask = (id: string) => nav.go({ page: 'tasks', task: id });
  const created = (id: string, name: string) => {
    setAdding(false);
    setMsg({ kind: 'ok', text: `Đã tạo lớp "${name}". Gửi mã lớp cho học sinh hoặc mời từng em.` });
    classes.reload();
    nav.jump({ page: 'class', id, tab: 'members', unit: null });
  };

  const page = (): ReactNode => {
    switch (at.page) {
      case 'class':
        return <ClassPage key={at.id} api={api} admin={admin} at={at} onChanged={classes.reload} />;
      case 'student':
        return <StudentPage key={at.studentId} api={api} at={at} />;
      case 'accounts':
        return <Accounts api={api} meId={me.id} guard={guard} />;
      case 'tasks':
        return (
          <Plain>
            <Tasks api={api} guard={guard} task={at.task} onTask={(task) => nav.jump({ page: 'tasks', task })} />
          </Plain>
        );
      case 'forms':
        return (
          <Plain>
            <FormsPage api={api} guard={guard} onOpenTask={openTask} />
          </Plain>
        );
      case 'extras':
        return (
          <Plain>
            <ExtrasPage api={api} onOpenTask={openTask} />
          </Plain>
        );
      case 'settings':
        return (
          <Plain>
            <SettingsPage api={api} guard={guard} />
          </Plain>
        );
      case 'monitor':
        return (
          <Plain>
            <MonitorPage api={api} />
          </Plain>
        );
      default:
        return single ? <p className="empty">{UI.loading}</p> : <ClassList admin={admin} load={classes} onAdd={() => setAdding(true)} />;
    }
  };

  const rail = useRail(at.page === 'tasks' && at.task !== null);
  return (
    <NavProvider value={nav}>
      <ToastProvider value={setMsg}>
        <MenuProvider value={openMenu}>
          <div className={rail ? 'app app--rail' : 'app'}>
            <Side
              me={me}
              at={at}
              classes={mine}
              problems={problems}
              open={menu}
              onClose={closeMenu}
              onAdd={() => setAdding(true)}
              onSignOut={() => {
                if (guard.current?.() ?? true) onSignOut();
              }}
            />
            <main className="main" ref={main}>
              {page()}
            </main>
          </div>
          {adding && <NewClass api={api} admin={admin} onClose={() => setAdding(false)} onCreated={created} />}
          <Toast msg={msg} onClose={closeMsg} />
        </MenuProvider>
      </ToastProvider>
    </NavProvider>
  );
}
