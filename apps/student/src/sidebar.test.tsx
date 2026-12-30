// @vitest-environment happy-dom
// Cột trái trên máy tính và iPad ngang (Spec 5.1, bản 0.5.31 tới 0.5.41).
import type { Me, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Api } from './app/apiClient';
import { initial } from './app/Face';
import { Chat } from './chat/Chat';
import { Sidebar, lessonProgress } from './chat/Sidebar';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
beforeEach(() => {
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ media, matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const item = (code: string, done = false) => ({ code, title: code, unit: Number(code.slice(1, 3)), lesson: Number(code[3]), taskNo: Number(code[4]), done });
const list: TaskList = { grade: 6, unit: 1, unitName: 'My New School', tasks: [item('60111', true), item('60112'), item('60121', true), item('60211')] };
const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'Nguyễn An', mustChangePassword: false, totpRequired: false };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('cột trái', () => {
  it('đếm bài đã xong theo Lesson, chỉ trong Unit đang học', () => {
    expect(lessonProgress(list)).toEqual([
      { lesson: 1, done: 1, total: 2 },
      { lesson: 2, done: 1, total: 1 },
    ]);
  });

  it('chữ cái ở thẻ tên lấy từ tên gọi, kể cả chữ có dấu gõ tách rời', () => {
    expect(['Lê Báo Cáo', 'nguyễn ánh', 'Nguyễn A\u0301nh', 'an', ' '].map(initial)).toEqual(['C', 'Á', 'Á', 'A', '']);
  });

  it('thứ tự từ trên xuống: Lesson, Kết quả, Lớp học, rồi Đổi mật khẩu, Báo lỗi và thẻ tên', () => {
    render(<Sidebar name="Nguyễn An" username="an" avatar={null} list={list} failed={false} onRetry={vi.fn()} invites={2} task={null} sheet={null} onLesson={vi.fn()} onOpen={vi.fn()} onSignOut={vi.fn()} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([
      'Lesson 1, đã xong 1 trên 2 bài',
      'Lesson 2, đã xong 1 trên 1 bài',
      'Kết quả của em',
      'Lớp học2',
      'Đổi mật khẩu',
      'Báo lỗi',
      'Nguyễn An, sửa hồ sơ',
      'Đăng xuất',
    ]);
    expect(within(screen.getByRole('navigation', { name: 'Tài khoản và báo lỗi' })).getByText(/^Bản \d/)).toBeTruthy();
  });

  it('vòng tiến độ: làm dở thì đầy một phần, xong cả Lesson thì có dấu tích', () => {
    render(<Sidebar name={null} username="an" avatar={null} list={{ ...list, tasks: [...list.tasks, item('60131')] }} failed={false} onRetry={vi.fn()} invites={0} task={null} sheet={null} onLesson={vi.fn()} onOpen={vi.fn()} onSignOut={vi.fn()} />);
    const ring = (n: number) => screen.getByRole('button', { name: new RegExp(`^Lesson ${n},`) }).querySelector('.ring');
    expect(ring(1)?.querySelector('.ring__fill')?.getAttribute('stroke-dasharray')).toBe('1 2');
    expect(ring(2)?.classList.contains('ring--done')).toBe(true);
    expect(ring(3)?.querySelector('.ring__fill')).toBeNull();
  });

  it('Lesson có tên thì hiện hai dòng, đúng Unit; cạnh tên Unit có tổng số bài', () => {
    const lessonTitles = [{ unit: 1, lesson: 1, title: 'Getting started' }, { unit: 2, lesson: 2, title: 'My house' }];
    render(<Sidebar name={null} username="an" avatar={null} list={{ ...list, lessonTitles }} failed={false} onRetry={vi.fn()} invites={0} task={null} sheet={null} onLesson={vi.fn()} onOpen={vi.fn()} onSignOut={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Lesson 1: Getting started, đã xong 1 trên 2 bài' }).className).toContain('side__item--two');
    expect(screen.getByRole('button', { name: 'Lesson 2, đã xong 1 trên 1 bài' }).className).not.toContain('side__item--two');
    expect(screen.queryByText('My house')).toBeNull();
    expect(within(screen.getByRole('heading', { level: 2 })).getByText('2/3')).toBeTruthy();
  });

  it('bấm thẻ tên thì mở hồ sơ; hộp hồ sơ nổi lên trên nên Lesson đang làm vẫn sáng', () => {
    const p = { onLesson: vi.fn(), onOpen: vi.fn(), onSignOut: vi.fn() };
    render(<Sidebar name="Nguyễn An" username="an" avatar="/api/me/avatar?v=5" list={list} failed={false} onRetry={vi.fn()} invites={0} task="60121" sheet="profile" {...p} />);
    expect(document.querySelector('.face img')?.getAttribute('src')).toBe('/api/me/avatar?v=5');
    expect(screen.getByRole('button', { name: /^Lesson 2,/ }).className).toContain('side__item--on');
    press('Nguyễn An, sửa hồ sơ');
    expect(p.onOpen).toHaveBeenCalledWith('profile');
  });

  it('đang làm bài thì đăng xuất phải hỏi lại; Ở lại thì tiêu điểm về nút Đăng xuất', () => {
    const p = { onLesson: vi.fn(), onOpen: vi.fn(), onSignOut: vi.fn() };
    render(<Sidebar name={null} username="an" avatar={null} list={list} failed={false} onRetry={vi.fn()} invites={2} task="60121" sheet="classes" {...p} />);
    expect(screen.getByRole('button', { name: /^Lớp học/ }).getAttribute('aria-current')).toBe('page');
    // Đang mở màn phủ thì Lesson đang làm không sáng cùng lúc.
    expect(screen.getByRole('button', { name: /^Lesson 2,/ }).className).not.toContain('side__item--on');
    press('Đăng xuất');
    expect(p.onSignOut).not.toHaveBeenCalled();
    press('Ở lại');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Đăng xuất' }));
    press('Đăng xuất');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Đăng xuất' }));
    expect(p.onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe('chat trên màn rộng', () => {
  const show = (more: Partial<Record<keyof Api, unknown>> = {}) => {
    const onSignOut = vi.fn();
    const api = { current: vi.fn().mockResolvedValue(null), tasks: vi.fn().mockResolvedValue(list), classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }), ...more } as unknown as Api;
    render(<Chat api={api} me={me} onMe={vi.fn()} onSignOut={onSignOut} onExpired={vi.fn()} />);
    return onSignOut;
  };

  it('không có nút ☰; bấm một Lesson thì mở keypad ở Lesson đó, không mở thẳng bài', async () => {
    const onSignOut = show();
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Lesson 2, đã xong 1 trên 1 bài' }));
    expect(within(screen.getByRole('dialog')).getByText('Lesson 2')).toBeTruthy();
    press('Đăng xuất');
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('nút Enter code chỉ có ở góc phải, mở keypad; keypad mở thì ba thẻ biến mất', async () => {
    show();
    await screen.findByRole('button', { name: 'Next task: 60112 · 60112' });
    const enter = screen.getByRole('button', { name: 'Enter code' });
    expect(screen.getByRole('banner').contains(enter)).toBe(true);
    fireEvent.click(enter);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Start here' })).toBeNull();
  });

  it('thẻ Next task mở thẳng mã đó như khi gõ, rồi ba thẻ biến mất', async () => {
    const open = vi.fn().mockResolvedValue({ status: 'later', code: '60112', title: 'Talk' });
    show({ open });
    fireEvent.click(await screen.findByRole('button', { name: /^Next task/ }));
    await waitFor(() => expect(open).toHaveBeenCalledWith('60112'));
    expect(screen.queryByRole('region', { name: 'Start here' })).toBeNull();
  });

  it('thẻ My results mở màn Kết quả của em; đóng thì tiêu điểm về thẻ', async () => {
    show({ report: vi.fn().mockReturnValue(new Promise(() => undefined)) });
    const card = await screen.findByRole('button', { name: /^My results/ });
    card.focus();
    fireEvent.click(card);
    expect(screen.getByRole('dialog', { name: 'Kết quả của em' })).toBeTruthy();
    press('Về Coach');
    await waitFor(() => expect(document.activeElement).toBe(card));
  });

  it('chưa biết có bài dở hay không thì chưa hiện thẻ nào', async () => {
    show({ current: vi.fn().mockReturnValue(new Promise(() => undefined)) });
    await screen.findByRole('button', { name: /^Lesson 1,/ });
    expect(within(screen.getByRole('region', { name: 'Start here' })).queryAllByRole('button')).toHaveLength(0);
  });

  it('màn phủ mở từ cột trái: cột trái vẫn dùng được; đóng thì tiêu điểm về nút đã bấm', async () => {
    show();
    const problem = screen.getByRole('button', { name: 'Báo lỗi' });
    problem.focus();
    fireEvent.click(problem);
    expect(screen.getByRole('dialog', { name: 'Báo lỗi' }).getAttribute('aria-modal')).toBeNull();
    press('Đổi mật khẩu');
    expect(screen.queryByRole('dialog', { name: 'Báo lỗi' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Đổi mật khẩu' })).toBeTruthy();
    problem.focus();
    fireEvent.click(problem);
    press('Về Coach');
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(problem));
  });
});
