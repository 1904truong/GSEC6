// @vitest-environment happy-dom
// Tải hỏng danh sách bài, Lesson mở sẵn ở keypad và câu hỏi trước khi bỏ bài đang làm (bản 0.5.42).
import type { Me, TaskList } from '@gsec/content';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { t } from './app/chatTexts';
import { Chat } from './chat/Chat';
import { startLesson } from './chat/resolve';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'An', mustChangePassword: false, totpRequired: false };
const item = (code: string, done = false) => ({ code, title: code, unit: Number(code.slice(1, 3)), lesson: Number(code[3]), taskNo: Number(code[4]), done });
const list: TaskList = { grade: 6, unit: 1, unitName: null, tasks: [item('60111', true), item('60121', true), item('60131')] };
const show = (tasks: Api['tasks'], wide = true) => {
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ media, matches: wide, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList);
  const api = { current: vi.fn().mockResolvedValue(null), tasks, classes: vi.fn().mockResolvedValue({ classes: [{ id: 'k', name: '6A', grade: 6, teacher: null, students: 1 }], invites: [] }) } as unknown as Api;
  const onExpired = vi.fn();
  render(<Chat api={api} me={me} onMe={vi.fn()} onSignOut={vi.fn()} onExpired={onExpired} />);
  return onExpired;
};
const offline = () => new ApiError(0, 'offline');

describe('danh sách bài', () => {
  it('tải hỏng thì cột trái có nút Thử lại; thử lại hỏng tiếp thì Coach không báo thêm lần nữa', async () => {
    const tasks = vi.fn().mockRejectedValueOnce(offline()).mockRejectedValueOnce(offline()).mockResolvedValue(list);
    show(tasks);
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(tasks).toHaveBeenCalledTimes(2));
    await act(async () => undefined);
    expect(screen.getAllByText(/can't reach the server/)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('button', { name: /^Lesson 3,/ })).toBeTruthy();
    expect(screen.queryByText('Chưa tải được danh sách bài.')).toBeNull();
  });

  it('có mạng lại thì tự tải, tải được rồi thì thôi; hết phiên thì về đăng nhập', async () => {
    const tasks = vi.fn().mockRejectedValueOnce(offline()).mockResolvedValue(list);
    show(tasks);
    await screen.findByText('Chưa tải được danh sách bài.');
    fireEvent(window, new Event('online'));
    await screen.findByRole('button', { name: /^Lesson 1,/ });
    fireEvent(window, new Event('online'));
    expect(tasks).toHaveBeenCalledTimes(2);
    cleanup();
    const onExpired = show(vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')));
    await waitFor(() => expect(onExpired).toHaveBeenCalled());
  });
});

describe('gõ 3 số cuối lúc danh sách bài chưa về', () => {
  const type = (text: string) => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  };

  it('chờ danh sách rồi mới trả lời, không báo sai là không có bài nào', async () => {
    let arrive: (l: TaskList) => void = () => undefined;
    show(vi.fn().mockReturnValue(new Promise<TaskList>((r) => (arrive = r))));
    type('999');
    await act(async () => undefined);
    expect(screen.queryByText(/No task ends in/)).toBeNull();
    await act(async () => arrive(list));
    expect(await screen.findByText(/No task ends in/)).toBeTruthy();
  });

  it('tải hỏng thì báo chưa kết nối được', async () => {
    show(vi.fn().mockRejectedValue(offline()));
    await screen.findByText(/can't reach the server/);
    type('113');
    await waitFor(() => expect(screen.getAllByText(/can't reach the server/)).toHaveLength(2));
    expect(screen.queryByText(/No task ends in/)).toBeNull();
  });
});

describe('Lesson mở sẵn ở keypad', () => {
  it('theo bài dở, rồi bài nên làm tiếp, làm hết thì Lesson cuối', () => {
    expect(startLesson(list, null)).toBe(3);
    expect(startLesson(list, '60121')).toBe(2);
    expect(startLesson({ ...list, tasks: list.tasks.map((x) => ({ ...x, done: true })) }, null)).toBe(3);
    expect(startLesson(null, null)).toBe(1);
  });

  it('nút Enter code lúc mới mở App mở đúng Lesson có bài nên làm tiếp', async () => {
    show(vi.fn().mockResolvedValue(list));
    await screen.findByRole('button', { name: /^Next task: 60131/ });
    fireEvent.click(screen.getByRole('button', { name: 'Enter code' }));
    expect(screen.getByRole('dialog').textContent).toContain('Lesson 3');
  });
});

describe('câu hỏi trước khi bỏ bài', () => {
  it('có dòng tiếng Việt nói rõ phần đang làm sẽ mất', () => {
    expect(t('chat.switchVi', { cur: '60111', code: '60112' })).toBe('Rời bài 60111 để mở bài 60112? Phần em đang làm ở bài 60111 sẽ mất.');
    expect(t('chat.restartVi', { code: '60111' })).toMatch(/60111.*sẽ mất/);
  });
});
