// Địa chỉ của từng trang (Spec 13.0 mục 5), nằm sau dấu # nên máy chủ tĩnh không phải cấu hình gì thêm: F5, Quay lại và gửi địa chỉ đều về đúng chỗ.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { LeaveGuard } from './useUnsaved';

const CLASS_TABS = { progress: 'tien-do', members: 'hoc-sinh', mistakes: 'cau-sai' } as const;
const ADMIN = { tasks: 'kho-task', forms: 'task-form', extras: 'noi-dung-phu', accounts: 'tai-khoan', settings: 'cau-hinh', monitor: 'giam-sat' } as const;
const CLASSES = 'lop';
const STUDENT = 'em';
const REPORT = 'bao-cao';
/** Chỗ của mã bài trong địa chỉ khi đang tạo bài mới. */
export const NEW_TASK = 'moi';

export type ClassTab = keyof typeof CLASS_TABS;
export type StudentTab = 'work' | 'report';
/** Một mục ở cột trái. */
export type Section = 'classes' | keyof typeof ADMIN;
export type Route =
  | { page: 'home' | 'classes' | 'forms' | 'extras' | 'accounts' | 'settings' | 'monitor' }
  | { page: 'tasks'; task: string | null }
  | { page: 'class'; id: string; tab: ClassTab; unit: number | null }
  | { page: 'student'; id: string; studentId: string; tab: StudentTab; unit: number | null };

const HOME: Route = { page: 'home' };

const keyOf = <T extends string>(table: Record<T, string>, slug: string | undefined): T | undefined => (Object.keys(table) as T[]).find((k) => table[k] === slug);

/** Địa chỉ lạ hoặc hỏng thì về trang mở đầu. */
export function parseRoute(hash: string): Route {
  const [path = '', search = ''] = hash.replace(/^#?\/?/, '').split('?');
  let parts: string[];
  try {
    parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return HOME;
  }
  const [top, id, sub, studentId, last] = parts;
  const n = Number(new URLSearchParams(search).get('unit'));
  const unit = Number.isInteger(n) && n > 0 ? n : null;
  if (top === CLASSES) {
    if (!id) return { page: 'classes' };
    if (sub === STUDENT && studentId) return { page: 'student', id, studentId, tab: last === REPORT ? 'report' : 'work', unit };
    return { page: 'class', id, tab: keyOf(CLASS_TABS, sub) ?? 'progress', unit };
  }
  const page = keyOf(ADMIN, top);
  if (!page) return HOME;
  return page === 'tasks' ? { page, task: id ?? null } : { page };
}

export function hrefOf(r: Route): string {
  const at = (...parts: string[]) => `#/${parts.map(encodeURIComponent).join('/')}`;
  if (r.page === 'home') return '#/';
  if (r.page === 'classes') return at(CLASSES);
  if (r.page === 'tasks') return at(ADMIN.tasks, ...(r.task === null ? [] : [r.task]));
  if (r.page !== 'class' && r.page !== 'student') return at(ADMIN[r.page]);
  const path = r.page === 'class' ? at(CLASSES, r.id, CLASS_TABS[r.tab]) : at(CLASSES, r.id, STUDENT, r.studentId, ...(r.tab === 'report' ? [REPORT] : []));
  return r.unit === null ? path : `${path}?unit=${r.unit}`;
}

export const sectionRoute = (s: Section): Route => (s === 'tasks' ? { page: 'tasks', task: null } : { page: s });

export const sectionOf = (r: Route): Section => (r.page === 'home' || r.page === 'class' || r.page === 'student' ? 'classes' : r.page);

/** Tên mục đọc lại từ bộ nhớ của máy; chữ lạ thì null. */
export const asSection = (s: string | null): Section | null => (s !== null && (s === 'classes' || s in ADMIN) ? (s as Section) : null);

export interface Nav {
  /** Đổi trang; đang có phần chưa lưu thì hỏi trước. */
  go: (to: Route) => void;
  /** Đổi trang không hỏi, khi trang đã tự hỏi rồi. `replace`: không thêm bước Quay lại. */
  jump: (to: Route, replace?: boolean) => void;
}

const NavContext = createContext<Nav | null>(null);
export const NavProvider = NavContext.Provider;
export const useNav = () => useContext(NavContext);

export function useRoute(guard: LeaveGuard): { route: Route; nav: Nav } {
  const [hash, setHash] = useState(() => location.hash);
  const now = useRef(hash);
  // Quay lại, Tiến tới hoặc sửa địa chỉ bằng tay: trình duyệt đã đổi địa chỉ rồi mới báo, ở lại thì đặt lại địa chỉ cũ.
  useEffect(() => {
    const changed = () => {
      if (location.hash === now.current) return;
      if (guard.current && !guard.current()) {
        history.pushState(null, '', now.current || hrefOf(HOME));
        return;
      }
      now.current = location.hash;
      setHash(now.current);
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, [guard]);
  const jump = useCallback((to: Route, replace = false) => {
    const next = hrefOf(to);
    if (next === now.current) return;
    now.current = next;
    if (replace) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
    setHash(next);
  }, []);
  const go = useCallback(
    (to: Route) => {
      if (hrefOf(to) !== now.current && (guard.current?.() ?? true)) jump(to);
    },
    [guard, jump],
  );
  return { route: useMemo(() => parseRoute(hash), [hash]), nav: useMemo(() => ({ go, jump }), [go, jump]) };
}
