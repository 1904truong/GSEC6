// @vitest-environment happy-dom
// Khung Console (Spec 13.0): địa chỉ từng trang, hỏi phần chưa lưu khi bấm Quay lại, trang mở đầu theo vai trò, menu ⋯, câu báo.
import type { Me } from '@gsec/content';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Api } from './app/apiClient';
import { App } from './app/App';
import { MoreMenu } from './app/MoreMenu';
import { hrefOf, parseRoute, useRoute, type Route } from './app/route';
import { TOAST_MS, Toast } from './app/Toast';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  history.replaceState(null, '', '#/');
  localStorage.clear();
});

const admin: Me = { id: 'a1', username: 'quantri', role: 'admin', displayName: null, mustChangePassword: false, totpRequired: false };
const fakeApi = (over: Partial<Api> = {}) =>
  ({
    me: vi.fn().mockResolvedValue(admin),
    tasks: vi.fn().mockResolvedValue({ tasks: [], units: [], lessons: [] }),
    accounts: vi.fn().mockResolvedValue({ accounts: [] }),
    classes: vi.fn().mockResolvedValue({ classes: [] }),
    monitor: vi.fn().mockResolvedValue({ problems: 0 }),
    ...over,
  }) as unknown as Api;

describe('địa chỉ trang', () => {
  const routes: [string, Route][] = [
    ['#/', { page: 'home' }],
    ['#/lop', { page: 'classes' }],
    ['#/lop/c1/hoc-sinh', { page: 'class', id: 'c1', tab: 'members', unit: null }],
    ['#/lop/c1/cau-sai?unit=2', { page: 'class', id: 'c1', tab: 'mistakes', unit: 2 }],
    ['#/lop/c1/em/s1', { page: 'student', id: 'c1', studentId: 's1', tab: 'work', unit: null }],
    ['#/lop/c1/em/s1/bao-cao?unit=1', { page: 'student', id: 'c1', studentId: 's1', tab: 'report', unit: 1 }],
    ['#/kho-task', { page: 'tasks', task: null }],
    ['#/kho-task/t%2F1', { page: 'tasks', task: 't/1' }],
    ['#/tai-khoan', { page: 'accounts' }],
    ['#/giam-sat', { page: 'monitor' }],
  ];
  it.each(routes)('%s đọc và ghi khớp nhau', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
    expect(hrefOf(route)).toBe(hash);
  });
  it('địa chỉ thiếu, lạ hoặc hỏng', () => {
    expect(parseRoute('')).toEqual({ page: 'home' });
    expect(parseRoute('#/khong-co')).toEqual({ page: 'home' });
    expect(parseRoute('#/lop/%E0%A4%A')).toEqual({ page: 'home' });
    expect(parseRoute('#/lop/c1/la?unit=x')).toEqual({ page: 'class', id: 'c1', tab: 'progress', unit: null });
  });

  it('phần chưa lưu: đổi trang hay bấm Quay lại đều hỏi; ở lại thì địa chỉ giữ nguyên', async () => {
    history.replaceState(null, '', '#/lop');
    const ask = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true);
    function Page() {
      const { route, nav } = useRoute(useRef(ask));
      return (
        <button type="button" onClick={() => nav.go({ page: 'accounts' })}>
          {route.page}
        </button>
      );
    }
    render(<Page />);
    fireEvent.click(screen.getByRole('button'));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(location.hash).toBe('#/lop');
    location.hash = '#/cau-hinh';
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(2));
    expect(location.hash).toBe('#/lop');
    expect(screen.getByRole('button', { name: 'classes' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(location.hash).toBe('#/tai-khoan');
    expect(screen.getByRole('button', { name: 'accounts' })).toBeTruthy();
    location.hash = '#/cau-hinh';
    await screen.findByRole('button', { name: 'settings' });
  });
});

describe('trang mở đầu', () => {
  it('Admin: lần đầu là Kho Task, lần sau là trang mở gần nhất', async () => {
    render(<App api={fakeApi()} />);
    await screen.findByRole('heading', { name: /^Kho Task/ });
    expect(location.hash).toBe('#/kho-task');
    fireEvent.click(screen.getByRole('link', { name: 'Tài khoản' }));
    await screen.findByRole('heading', { name: 'Tài khoản' });
    expect(screen.getByRole('link', { name: 'Tài khoản' }).getAttribute('aria-current')).toBe('page');
    expect(document.title).toBe('Tài khoản · Pinta English · Quản lý');
    cleanup();
    history.replaceState(null, '', '#/');
    render(<App api={fakeApi()} />);
    await screen.findByRole('heading', { name: 'Tài khoản' });
  });

  it('giáo viên mở địa chỉ của Admin thì về Lớp của tôi', async () => {
    history.replaceState(null, '', '#/tai-khoan');
    const api = fakeApi({ me: vi.fn().mockResolvedValue({ ...admin, role: 'teacher' }) });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Lớp của tôi' });
    await waitFor(() => expect(location.hash).toBe('#/lop'));
    expect(api.accounts).not.toHaveBeenCalled();
  });

  it('điện thoại: nút ☰ mở cột trái, Esc đóng và trả tiêu điểm về nút', async () => {
    render(<App api={fakeApi()} />);
    const button = await screen.findByRole('button', { name: 'Mở menu' });
    button.focus();
    fireEvent.click(button);
    expect(document.querySelector('.side--open')).toBeTruthy();
    expect(document.activeElement?.textContent).toBe('Lớp học');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('.side--open')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe('menu ⋯ và câu báo', () => {
  it('bàn phím: mở thì đứng ở mục đầu, mũi tên đi vòng, Esc đóng; bấm ra ngoài cũng đóng', () => {
    const one = vi.fn();
    const two = vi.fn();
    render(<MoreMenu name="an" items={[{ label: 'Một', icon: null, onPick: one }, { label: 'Hai', icon: null, bad: true, onPick: two }]} />);
    const button = screen.getByRole('button', { name: 'Việc khác: an' });
    const key = (k: string) => fireEvent.keyDown(document.activeElement as Element, { key: k });
    fireEvent.click(button);
    expect(document.activeElement?.textContent).toBe('Một');
    key('ArrowDown');
    expect(document.activeElement?.textContent).toBe('Hai');
    key('ArrowDown');
    expect(document.activeElement?.textContent).toBe('Một');
    key('ArrowUp');
    expect(document.activeElement?.textContent).toBe('Hai');
    key('Escape');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Hai' }));
    expect(two).toHaveBeenCalledOnce();
    expect(one).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('câu báo tự tắt; câu lỗi ở lại lâu hơn', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const { rerender } = render(<Toast msg={{ kind: 'ok', text: 'Đã lưu' }} onClose={onClose} />);
    act(() => void vi.advanceTimersByTime(TOAST_MS.ok));
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<Toast msg={{ kind: 'err', text: 'Hỏng' }} onClose={onClose} />);
    act(() => void vi.advanceTimersByTime(TOAST_MS.ok));
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(TOAST_MS.err));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
