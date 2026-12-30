// @vitest-environment happy-dom
// Menu ☰, màn Kết quả của em và màn Đổi mật khẩu (Spec 10.4a mục 8, bản 0.5.30).
import type { Me, Report, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { Chat } from './chat/Chat';
import { MenuPanel } from './chat/MenuPanel';
import { ResultsScreen, resultsError, startUnit, unitsOf } from './report/ResultsScreen';
import { changeError } from './session/ChangePassword';
import { PasswordScreen } from './session/PasswordScreen';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(cleanup);

const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'Nguyễn An', mustChangePassword: false, totpRequired: false };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

const item = (code: string) => ({ code, title: code, unit: Number(code.slice(1, 3)), lesson: Number(code[3]), taskNo: Number(code[4]), done: false });
const list: TaskList = { grade: 6, unit: 1, unitName: 'My New School', tasks: [item('60111'), item('60121')] };
const unit: Report = {
  kind: 'unit', code: '60100', grade: 6, unit: 1, unitName: 'My New School', lesson: null, lessonTitle: null, done: 1, total: 2, complete: false,
  lessons: [{ lesson: 1, title: 'Getting started', code: '60110', done: 1, total: 1, complete: true }, { lesson: 2, title: null, code: '60120', done: 0, total: 1, complete: false }],
  tasks: [], strengths: [], review: [], milestones: [1], streak: 0,
};
const lesson: Report = {
  ...unit, kind: 'lesson', code: '60110', lesson: 1, lessonTitle: 'Getting started', done: 1, total: 1, complete: true,
  tasks: [{ code: '60111', title: 'Words', lesson: 1, optional: false, runs: 1, result: { kind: 'scored', first: 1, total: 5 } }],
  review: [{ code: '60111', title: 'Words' }],
};
const reportApi = () => vi.fn((code: string) => (code === '60110' ? Promise.resolve(lesson) : Promise.resolve({ ...unit, code })));

describe('menu ☰', () => {
  const show = (over: Partial<Parameters<typeof MenuPanel>[0]> = {}) => {
    const p = { onOpen: vi.fn(), onSignOut: vi.fn(), onClose: vi.fn() };
    render(<MenuPanel name="Nguyễn An" username="an" avatar={null} invites={0} task={null} {...p} {...over} />);
    return p;
  };

  it('có thẻ tên mở hồ sơ và năm mục đúng thứ tự; chưa có họ tên thì chỉ tên đăng nhập', () => {
    const p = show({ invites: 2 });
    expect(screen.getByText('Nguyễn An')).toBeTruthy();
    expect(screen.getByText('@an')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['ANguyễn An@an', 'Kết quả của em', 'Lớp học2', 'Đổi mật khẩu', 'Báo lỗi', 'Đăng xuất']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Nguyễn An, sửa hồ sơ' }));
    for (const name of [/sửa hồ sơ$/, /^Kết quả/, /^Lớp học/, /^Đổi mật khẩu/, /^Báo lỗi/]) press(name);
    expect(p.onOpen.mock.calls.flat()).toEqual(['profile', 'results', 'classes', 'password', 'problem']);
    cleanup();
    show({ name: null });
    expect(screen.getByText('an')).toBeTruthy();
    expect(screen.queryByText('@an')).toBeNull();
  });

  it('không có bài đang mở thì đăng xuất luôn', () => {
    const p = show();
    press('Đăng xuất');
    expect(p.onSignOut).toHaveBeenCalledTimes(1);
  });

  it('đang làm bài thì hỏi lại: Ở lại đóng menu, Đăng xuất mới thoát', () => {
    const p = show({ task: '60111' });
    press('Đăng xuất');
    expect(p.onSignOut).not.toHaveBeenCalled();
    const ask = screen.getByRole('alertdialog', { name: 'Đăng xuất' });
    expect(within(ask).getByText(/Em đang làm bài 60111/)).toBeTruthy();
    press('Ở lại');
    expect(p.onClose).toHaveBeenCalledTimes(1);
    expect(p.onSignOut).not.toHaveBeenCalled();
    press('Đăng xuất');
    expect(p.onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe('Kết quả của em', () => {
  const show = (api: Partial<Api>) => {
    const p = { onOpen: vi.fn(), onClose: vi.fn(), onExpired: vi.fn() };
    render(<ResultsScreen api={api as Api} {...p} />);
    return p;
  };

  it('mở ra cả Unit, vào từng Lesson, làm lại mã cần ôn, quay về cả Unit không tải lại', async () => {
    const report = reportApi();
    const p = show({ tasks: vi.fn().mockResolvedValue(list), report });
    expect(await screen.findByText('Unit 1 report')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Chọn Unit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'See results' })).toBeNull();
    press(/^Lesson 1 · Getting started/);
    expect(await screen.findByText('Lesson 1 report')).toBeTruthy();
    press('Làm lại 60111');
    expect(p.onOpen).toHaveBeenCalledWith('60111');
    press('Cả Unit 1');
    expect(screen.getByText('Unit 1 report')).toBeTruthy();
    expect(report.mock.calls.flat()).toEqual(['60100', '60110']);
  });

  it('có từ hai Unit thì chọn được Unit; Unit gần nhất đã ẩn thì lấy Unit đầu có bài', async () => {
    const two = { ...list, tasks: [...list.tasks, item('60211')] };
    expect(unitsOf(two)).toEqual([1, 2]);
    expect(startUnit({ ...two, unit: 2 })).toBe(2);
    expect(startUnit({ ...two, unit: 9 })).toBe(1);
    expect(startUnit({ ...two, unit: 9, tasks: [] })).toBe(9);
    const report = reportApi();
    show({ tasks: vi.fn().mockResolvedValue(two), report });
    fireEvent.click(await screen.findByRole('button', { name: 'Unit 2' }));
    await waitFor(() => expect(report).toHaveBeenCalledWith('60200'));
  });

  it('lỗi mạng thì báo và thử lại được; hết phiên thì về đăng nhập', async () => {
    const tasks = vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue(list);
    show({ tasks, report: reportApi() });
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Unit 1 report')).toBeTruthy();
    cleanup();
    const p = show({ tasks: vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')) });
    await waitFor(() => expect(p.onExpired).toHaveBeenCalled());
    expect(resultsError(new ApiError(404, 'not_found'))).toMatch(/Chưa có bài/);
    expect(resultsError(new Error('x'))).toMatch(/Có lỗi/);
  });

  it('trong chat: Làm lại thì đóng màn và mở mã đó', async () => {
    const open = vi.fn().mockRejectedValue(new ApiError(404, 'not_found'));
    const api = { current: vi.fn().mockResolvedValue(null), tasks: vi.fn().mockResolvedValue(list), classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }), open, report: reportApi() } as unknown as Api;
    render(<Chat api={api} me={me} onMe={vi.fn()} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    press('Menu');
    press('Kết quả của em');
    fireEvent.click(await screen.findByRole('button', { name: /^Lesson 1/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Làm lại 60111' }));
    expect(screen.queryByRole('dialog', { name: 'Kết quả của em' })).toBeNull();
    await waitFor(() => expect(open).toHaveBeenCalledWith('60111'));
  });
});

describe('Đổi mật khẩu', () => {
  const show = (changePassword: Api['changePassword'], role: Me['role'] = 'student') => {
    const p = { onClose: vi.fn(), onExpired: vi.fn() };
    render(<PasswordScreen api={{ changePassword }} role={role} {...p} />);
    return p;
  };
  const type = (current: string, next: string, again = next) => {
    fireEvent.change(screen.getByLabelText('Mật khẩu hiện tại'), { target: { value: current } });
    fireEvent.change(screen.getByLabelText('Mật khẩu mới'), { target: { value: next } });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu mới'), { target: { value: again } });
    press('Lưu mật khẩu');
  };

  it('sai mật khẩu hiện tại thì báo; đổi được thì báo máy khác đã đăng xuất và xóa các ô', async () => {
    const change = vi.fn().mockRejectedValueOnce(new ApiError(401, 'invalid_login')).mockResolvedValue(me);
    const p = show(change);
    type('cu-12345', 'moi-12345', 'moi-12346');
    expect(screen.getByText(/chưa giống nhau/)).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
    type('cu-12345', 'moi-12345');
    expect(await screen.findByText('Mật khẩu hiện tại chưa đúng.')).toBeTruthy();
    expect(p.onExpired).not.toHaveBeenCalled();
    press('Lưu mật khẩu');
    expect(await screen.findByText(/Các máy khác đã được đăng xuất/)).toBeTruthy();
    expect(change).toHaveBeenLastCalledWith('cu-12345', 'moi-12345');
    expect((screen.getByLabelText('Mật khẩu mới') as HTMLInputElement).value).toBe('');
  });

  it('hết phiên thì về đăng nhập; Admin cần 12 ký tự; mật khẩu dễ đoán có câu riêng', async () => {
    const p = show(vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')));
    type('cu-12345', 'moi-12345');
    await waitFor(() => expect(p.onExpired).toHaveBeenCalled());
    cleanup();
    const change = vi.fn();
    show(change, 'admin');
    type('cu-12345', 'moi-12345');
    expect(screen.getByText('Mật khẩu mới cần ít nhất 12 ký tự.')).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
    expect(changeError(new ApiError(400, 'weak_password', { problems: ['common'] }))).toMatch(/easy to guess/);
  });
});
