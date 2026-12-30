// @vitest-environment happy-dom
// Trang Giáo viên (Spec 10.4): lớp, lời mời, tiến độ, câu sai nhiều, chi tiết học sinh, CSV.
import type { AttemptWork, ClassDetail, ClassListItem, ClassMistakes, ClassProgress, Me, Report, StudentWork } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { App } from './app/App';
import { lessonsOf } from './classes/StudentPage';
import { csvCell, progressCsv } from './classes/csv';
import { cellKind, cellShort, cellText, inviteMessage, resultText, shortName } from './classes/labels';

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '#/');
  localStorage.clear();
});

const teacher: Me = { id: 'g1', username: 'co-lan', role: 'teacher', displayName: 'Cô Lan', mustChangePassword: false, totpRequired: false };
const admin: Me = { ...teacher, id: 'a1', username: 'quantri', role: 'admin', displayName: null };
const row: ClassListItem = { id: 'c1', name: '6A', grade: 6, teacher: 'Cô Lan', joinCode: 'ABCD23', students: 1, pending: 1, unit: 2, average: 41 };
const second: ClassListItem = { ...row, id: 'c2', name: '7B', grade: 7, joinCode: 'EFGH45', students: 0, pending: 0, average: null };
const detail: ClassDetail = { ...row, members: [{ id: 's1', name: 'Nguyễn An', username: 'an', joinedAt: 0 }], invites: [{ id: 'i1', username: 'binh', createdAt: 0 }] };
const units = [{ unit: 1, name: 'My New School' }, { unit: 2, name: null }];
const progress: ClassProgress = {
  unit: 2,
  units,
  tasks: [
    { code: '60211', title: 'A', lesson: 1 },
    { code: '60212', title: 'B', lesson: 1 },
    { code: '60221', title: 'C', lesson: 2 },
  ],
  students: [
    {
      id: 's1',
      name: 'Nguyễn An',
      username: 'an',
      cells: [
        { status: 'done', runs: 2, result: { kind: 'scored', first: 4, total: 5 }, review: false },
        { status: 'done', runs: 1, result: { kind: 'open', label: 'kept' }, review: true },
        { status: 'started', runs: 0, result: null, review: false },
      ],
    },
  ],
};
const mistakes: ClassMistakes = { unit: 2, units, tasks: [{ code: '60211', title: 'A', items: [{ n: 3, text: 'She is my friend.', students: 4, missed: 3 }] }] };
const run = { id: 'a1', code: '60211', title: 'A', status: 'finished' as const, startedAt: 0, finishedAt: 1, result: { kind: 'scored' as const, first: 4, total: 5 } };
const work: StudentWork = {
  unit: 2,
  units,
  grade: 6,
  className: '6A',
  student: { id: 's1', name: 'Nguyễn An', username: 'an' },
  tasks: progress.tasks,
  attempts: [{ ...run, review: false }, { ...run, id: 'a2', status: 'abandoned', result: null, review: false }],
};
const attempt: AttemptWork = {
  ...run,
  criteria: [{ text: 'Main idea', label: 'ready' }],
  items: [{ n: 1, text: 'I have a bag.', answers: ['b', 'a'], label: 'second', tries: 2, hintsUsed: 1, inputMode: 'tap' }],
};

const report: Report = {
  kind: 'unit', code: '60200', grade: 6, unit: 2, unitName: null, lesson: null, lessonTitle: null, done: 1, total: 3, complete: false,
  lessons: [{ lesson: 1, title: 'Getting started', code: '60210', done: 1, total: 1, complete: true }, { lesson: 2, title: null, code: '60220', done: 0, total: 2, complete: false }],
  tasks: [
    { code: '60211', title: 'A', lesson: 1, optional: false, runs: 2, result: { kind: 'open', label: 'kept' } },
    { code: '60221', title: 'C', lesson: 2, optional: true, runs: 0, result: null },
  ],
  strengths: ['repeat'], review: [{ code: '60211', title: 'A' }], milestones: [1], streak: 2,
};

function fakeApi(over: Partial<Api> = {}): Api {
  const ok = () => vi.fn().mockResolvedValue({ ok: true });
  return {
    me: vi.fn().mockResolvedValue(teacher),
    monitor: vi.fn().mockResolvedValue({ problems: 0 }),
    classes: vi.fn().mockResolvedValue({ classes: [row, second] }),
    createClass: vi.fn().mockResolvedValue({ id: 'c3' }),
    classDetail: vi.fn().mockResolvedValue(detail),
    setGrade: ok(),
    invite: ok(),
    cancelInvite: ok(),
    removeStudent: ok(),
    progress: vi.fn().mockResolvedValue(progress),
    mistakes: vi.fn().mockResolvedValue(mistakes),
    studentWork: vi.fn().mockResolvedValue(work),
    attemptWork: vi.fn().mockResolvedValue(attempt),
    report: vi.fn().mockResolvedValue(report),
    recording: vi.fn().mockResolvedValue(new Blob(['x'], { type: 'audio/wav' })),
    accounts: vi.fn().mockResolvedValue({ accounts: [{ id: 'g1', role: 'teacher', status: 'active', username: 'co-lan', fullName: 'Cô Lan' }, { id: 's1', role: 'student', status: 'active', username: 'an', fullName: 'An' }] }),
    ...over,
  } as unknown as Api;
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const follow = (name: string) => fireEvent.click(screen.getByRole('link', { name }));
const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));
function pick(owner: string, item: string) {
  press(`Việc khác: ${owner}`);
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
}
/** Mở Console ngay ở một địa chỉ, như khi F5. */
function open(api: Api, hash = '#/lop') {
  history.replaceState(null, '', hash);
  render(<App api={api} />);
}
async function openClass(api: Api, tab = 'hoc-sinh') {
  open(api, `#/lop/c1/${tab}`);
  await screen.findByRole('heading', { name: '6A' });
}

describe('danh sách lớp', () => {
  it('giáo viên: thẻ từng lớp, cột trái liệt kê lớp; tạo lớp xong thì mở lớp mới ở phần Học sinh', async () => {
    const api = fakeApi({ createClass: vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue({ id: 'c3' }) });
    open(api);
    await screen.findByText('Trung bình xong Unit 2');
    expect(screen.getByText('41%')).toBeTruthy();
    expect(screen.getByText('1 lời mời chờ')).toBeTruthy();
    // Hai khối thì xếp theo khối; lớp chưa có học sinh thì nhắc gửi mã.
    expect(screen.getAllByRole('heading', { level: 2 }).map((x) => x.textContent)).toEqual(['Khối 6 1 lớp', 'Khối 7 1 lớp']);
    expect(screen.getByText('Gửi mã lớp để học sinh vào lớp.')).toBeTruthy();
    const side = within(screen.getByRole('navigation', { name: 'Menu' }));
    expect(side.getAllByRole('link').map((x) => x.getAttribute('href'))).toEqual(['#/lop/c1/tien-do', '#/lop/c2/tien-do']);
    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo lớp' })[1] as HTMLElement);
    const form = await dialog('Tạo lớp');
    expect(form.queryByLabelText('Giáo viên')).toBeNull();
    fireEvent.change(form.getByLabelText('Tên lớp'), { target: { value: ' 7C ' } });
    fireEvent.change(form.getByLabelText('Khối'), { target: { value: '7' } });
    fireEvent.click(form.getByRole('button', { name: 'Tạo lớp' }));
    await form.findByText(/Chưa kết nối/);
    fireEvent.click(form.getByRole('button', { name: 'Tạo lớp' }));
    await screen.findByText(/^Đã tạo lớp "7C"/);
    expect(api.createClass).toHaveBeenLastCalledWith({ name: '7C', grade: 7 });
    expect(location.hash).toBe('#/lop/c3/hoc-sinh');
    await waitFor(() => expect(api.classDetail).toHaveBeenCalledWith('c3'));
  });

  it('giáo viên chỉ có một lớp thì mở luôn lớp đó', async () => {
    open(fakeApi({ classes: vi.fn().mockResolvedValue({ classes: [row] }) }), '#/');
    await screen.findByRole('heading', { name: '6A' });
    expect(location.hash).toBe('#/lop/c1/tien-do');
    expect(screen.queryByRole('link', { name: 'Về Lớp học' })).toBeNull();
  });

  it('Admin: thẻ mọi lớp kèm tên giáo viên, tạo lớp phải chọn giáo viên; vào lớp có nút về danh sách', async () => {
    const api = fakeApi({ me: vi.fn().mockResolvedValue(admin), classes: vi.fn().mockResolvedValue({ classes: [row, { ...second, grade: 6, teacher: null, students: 3 }] }) });
    open(api);
    await screen.findByText('ABCD23');
    expect(screen.getByText('Khối 6 · Cô Lan')).toBeTruthy();
    expect(screen.getByText('Khối 6 · Giáo viên chưa ghi tên')).toBeTruthy();
    // Một khối thì không chia nhóm; có học sinh mà không có số là khối chưa có bài.
    expect(screen.queryByRole('heading', { name: /^Khối/ })).toBeNull();
    expect(screen.getByText('Khối này chưa có bài.')).toBeTruthy();
    press('Tạo lớp');
    const form = await dialog('Tạo lớp');
    await form.findByRole('option', { name: 'Cô Lan (co-lan)' });
    // Ô chọn chỉ có dòng nhắc và giáo viên, không có học sinh.
    expect(within(form.getByLabelText('Giáo viên')).getAllByRole('option')).toHaveLength(2);
    fireEvent.change(form.getByLabelText('Tên lớp'), { target: { value: '8C' } });
    expect((form.getByRole('button', { name: 'Tạo lớp' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(form.getByLabelText('Giáo viên'), { target: { value: 'g1' } });
    fireEvent.click(form.getByRole('button', { name: 'Tạo lớp' }));
    await waitFor(() => expect(api.createClass).toHaveBeenLastCalledWith({ name: '8C', grade: 6, teacherId: 'g1' }));
    await screen.findByRole('heading', { name: '6A' });
    follow('Về Lớp học');
    fireEvent.click(await screen.findByRole('link', { name: '6A' }));
    expect(location.hash).toBe('#/lop/c1/tien-do');
  });

  it('chưa có lớp nào; tải lỗi thì có nút Thử lại', async () => {
    open(fakeApi({ classes: vi.fn().mockResolvedValue({ classes: [] }) }));
    await screen.findByText('Chưa có lớp nào.');
    cleanup();
    open(fakeApi({ classes: vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue({ classes: [row, second] }) }));
    await screen.findByText(/Chưa kết nối/);
    press('Thử lại');
    await screen.findByText('Trung bình xong Unit 2');
    expect(screen.queryByText(/Chưa kết nối/)).toBeNull();
  });
});

describe('một lớp', () => {
  it('mời, hủy lời mời, bỏ học sinh có hỏi, đổi khối', async () => {
    const api = fakeApi({ invite: vi.fn().mockRejectedValueOnce(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 })).mockResolvedValue({ ok: true }) });
    await openClass(api);
    press('Mời học sinh');
    const form = await dialog('Mời học sinh');
    fireEvent.change(form.getByLabelText('Tên đăng nhập của học sinh'), { target: { value: 'chi' } });
    fireEvent.click(form.getByRole('button', { name: 'Gửi lời mời' }));
    await form.findByText(/Thử lại sau 2 phút/);
    fireEvent.click(form.getByRole('button', { name: 'Gửi lời mời' }));
    await screen.findByText(/Nếu tên đăng nhập đúng/);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.invite).toHaveBeenLastCalledWith('c1', 'chi');
    expect(screen.getByText('Lời mời đang chờ')).toBeTruthy();
    press('Hủy lời mời binh');
    await screen.findByText('Đã hủy lời mời "binh".');
    pick('Nguyễn An', 'Bỏ khỏi lớp');
    fireEvent.click((await dialog('Bỏ khỏi lớp')).getByRole('button', { name: 'Hủy' }));
    expect(api.removeStudent).not.toHaveBeenCalled();
    pick('Nguyễn An', 'Bỏ khỏi lớp');
    fireEvent.click((await dialog('Bỏ khỏi lớp')).getByRole('button', { name: 'Bỏ khỏi lớp' }));
    await screen.findByText('Đã bỏ Nguyễn An khỏi lớp.');
    pick('lớp 6A', 'Đổi khối của lớp');
    const grade = await dialog('Đổi khối của lớp');
    expect((grade.getByRole('button', { name: 'Đổi khối' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(grade.getByLabelText('Khối'), { target: { value: '7' } });
    fireEvent.click(grade.getByRole('button', { name: 'Đổi khối' }));
    await screen.findByText('Đã đổi sang Khối 7.');
    expect(api.setGrade).toHaveBeenCalledWith('c1', 7);
  });

  it('sao chép mã và tin nhắn mẫu; trình duyệt chặn thì báo', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
    await openClass(fakeApi());
    press('Sao chép mã lớp');
    await screen.findByText('Đã sao chép mã lớp.');
    pick('lớp 6A', 'Sao chép tin nhắn mẫu');
    await screen.findByText('Đã sao chép tin nhắn mẫu.');
    expect(writeText).toHaveBeenLastCalledWith(inviteMessage('6A', 'ABCD23'));
    press('Sao chép mã lớp');
    await screen.findByText(/không cho sao chép/);
    press('Đóng câu báo');
    expect(screen.queryByText(/không cho sao chép/)).toBeNull();
  });

  it('tiến độ: gộp theo Lesson, bấm tên Lesson mới hiện từng mã; ghi số mã cần ôn', async () => {
    await openClass(fakeApi(), 'tien-do');
    const table = within(await screen.findByRole('region', { name: 'Bảng tiến độ' }));
    const cells = () => within(table.getAllByRole('row')[1] as HTMLElement).getAllByRole('cell').map((x) => x.textContent);
    expect(cells()).toEqual(['2/3', '2/2, 1 mã cần ôn', '0/1']);
    expect(table.queryByText('60211')).toBeNull();
    fireEvent.click(table.getByRole('button', { name: 'Lesson 1' }));
    expect(table.getByText('60211').getAttribute('title')).toBe('A');
    expect(cells()).toEqual(['2/3', '2/2, 1 mã cần ôn', '4/54/5 đúng ngay', 'Chưa đạtGiữ bài chưa đạt', '0/1']);
    expect(document.querySelectorAll('.cell--review')).toHaveLength(1);
    fireEvent.click(table.getByRole('button', { name: 'Lesson 1' }));
    expect(table.queryByText('60211')).toBeNull();
  });

  it('Unit nằm ở địa chỉ; bấm tên học sinh xem bài làm, có cả mã chưa làm, rồi về đúng bảng tiến độ', async () => {
    const api = fakeApi();
    await openClass(api, 'tien-do');
    fireEvent.change(await screen.findByLabelText('Unit'), { target: { value: '1' } });
    await waitFor(() => expect(api.progress).toHaveBeenLastCalledWith('c1', 1));
    expect(location.hash).toBe('#/lop/c1/tien-do?unit=1');
    fireEvent.click(await screen.findByRole('link', { name: 'Nguyễn An' }));
    await screen.findByText('Bỏ dở');
    expect(api.studentWork).toHaveBeenLastCalledWith('c1', 's1', 2);
    expect(screen.getByText('an · đã xong 1/3 của Unit 2')).toBeTruthy();
    expect(screen.getByText('Lượt trước')).toBeTruthy();
    expect(screen.getAllByText('Chưa làm')).toHaveLength(2);
    press('Xem bài 60211');
    await screen.findByText('Main idea: Đạt ngay');
    expect(screen.getByText('Đạt lần 2')).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['b', 'a']);
    follow('Về 6A');
    await screen.findByRole('region', { name: 'Bảng tiến độ' });
    expect(location.hash).toBe('#/lop/c1/tien-do?unit=2');
  });

  it('học sinh vào lớp trong lúc trang đang mở: sang phần khác thì bảng, sĩ số và cột trái là số mới', async () => {
    const empty = { ...detail, members: [], invites: [] };
    const api = fakeApi({
      classDetail: vi.fn().mockResolvedValueOnce(empty).mockResolvedValue(detail),
      progress: vi.fn().mockResolvedValueOnce({ ...progress, students: [] }).mockResolvedValue(progress),
      classes: vi.fn().mockResolvedValueOnce({ classes: [{ ...row, students: 0 }, second] }).mockResolvedValue({ classes: [row, second] }),
    });
    await openClass(api);
    expect(screen.getByRole('heading', { name: 'Lớp chưa có học sinh' })).toBeTruthy();
    follow('Tiến độ');
    await within(await screen.findByRole('region', { name: 'Bảng tiến độ' })).findByText('Nguyễn An');
    expect(await screen.findByText('Khối 6 · 1 học sinh')).toBeTruthy();
    expect(await within(screen.getByRole('navigation', { name: 'Menu' })).findByText('1 em')).toBeTruthy();
  });

  it('lớp chưa có học sinh: hai cách mời thay cho bảng; có lời mời chờ thì chỉ sang phần Học sinh', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
    const api = fakeApi({ classDetail: vi.fn().mockResolvedValue({ ...detail, members: [] }), progress: vi.fn().mockResolvedValue({ ...progress, students: [] }) });
    await openClass(api, 'tien-do');
    expect(screen.getByRole('heading', { name: 'Lớp chưa có học sinh' })).toBeTruthy();
    expect(screen.queryByLabelText('Unit')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Xuất CSV' })).toBeNull();
    press('Sao chép tin nhắn');
    await screen.findByText('Đã sao chép tin nhắn mẫu.');
    expect(writeText).toHaveBeenLastCalledWith(inviteMessage('6A', 'ABCD23'));
    press('Mời học sinh');
    fireEvent.click((await dialog('Mời học sinh')).getByRole('button', { name: 'Hủy' }));
    follow('Đang chờ 1 em chấp nhận lời mời');
    expect(location.hash).toBe('#/lop/c1/hoc-sinh');
    expect(await screen.findByText('Lời mời đang chờ')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Lớp chưa có học sinh' })).toBeNull();
  });

  it('khối mới có một Unit thì ghi tên Unit, không có ô chọn', async () => {
    await openClass(fakeApi({ progress: vi.fn().mockResolvedValue({ ...progress, unit: 1, units: units.slice(0, 1) }) }), 'tien-do');
    await screen.findByText('Unit 1 · My New School');
    expect(screen.queryByLabelText('Unit')).toBeNull();
  });

  it('nghe ghi âm: chỉ câu có bản ghi mới có nút, chỉ tải khi bấm; bản ghi mất thì báo', async () => {
    const recorded: AttemptWork = { ...attempt, items: [{ ...(attempt.items[0] as AttemptWork['items'][number]), recordingMs: 2000 }, { ...(attempt.items[0] as AttemptWork['items'][number]), n: 2 }] };
    const recording = vi.fn().mockRejectedValueOnce(new ApiError(404, 'not_found')).mockResolvedValue(new Blob(['x']));
    open(fakeApi({ attemptWork: vi.fn().mockResolvedValue(recorded), recording }), '#/lop/c1/em/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'Xem bài 60211' }));
    await screen.findByRole('button', { name: 'Nghe câu 1' });
    expect(screen.queryByRole('button', { name: 'Nghe câu 2' })).toBeNull();
    expect(recording).not.toHaveBeenCalled();
    press('Nghe câu 1');
    await screen.findByText('Bản ghi không còn.');
    press('Nghe câu 1');
    await waitFor(() => expect(document.querySelector('audio')?.getAttribute('src')).toMatch(/^blob:/));
    expect(recording).toHaveBeenLastCalledWith('c1', 's1', 'a1', 1);
  });

  it('báo cáo: cả Unit rồi từng Lesson; bài mở chỉ có nhãn; mã không bắt buộc có ghi chú', async () => {
    const api = fakeApi();
    open(api, '#/lop/c1/em/s1');
    fireEvent.click(await screen.findByRole('link', { name: 'Báo cáo' }));
    expect(location.hash).toBe('#/lop/c1/em/s1/bao-cao');
    await screen.findByText('1/3 mã bắt buộc');
    expect(api.report).toHaveBeenLastCalledWith('c1', 's1', '60200');
    expect(screen.getByText('Đọc theo mẫu')).toBeTruthy();
    expect(screen.getByText('Giữ bài chưa đạt')).toBeTruthy();
    expect(screen.getByText('Lesson 1, 1 mã')).toBeTruthy();
    expect(screen.getByText(/không bắt buộc/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Báo cáo'), { target: { value: '2' } });
    await waitFor(() => expect(api.report).toHaveBeenLastCalledWith('c1', 's1', '60220'));
  });

  it('câu sai nhiều hiện số em; khối chưa có bài thì nói rõ', async () => {
    await openClass(fakeApi());
    follow('Câu sai nhiều');
    await screen.findByText('3/4 em');
    expect(screen.getByText('She is my friend.')).toBeTruthy();
    cleanup();
    await openClass(fakeApi({ mistakes: vi.fn().mockResolvedValue({ unit: null, units: [], tasks: [] }) }), 'cau-sai');
    await screen.findByText(/chưa có bài nào được xuất bản/);
  });
});

describe('chữ kết quả và CSV', () => {
  it('tên gọi ngắn của lớp', () => {
    expect(['6A Trường Nguyễn Du', ' A1 ', 'Lớptiếnganh'].map(shortName)).toEqual(['6A', 'A1', 'Lớpt']);
  });

  it('bài mở chỉ có nhãn; ô chưa làm để trống', () => {
    expect(resultText({ kind: 'scale', average: 83 })).toBe('83 điểm');
    expect(resultText({ kind: 'scale', average: null })).toBe('Chưa chấm');
    expect(resultText({ kind: 'saved' })).toBe('Đã lưu');
    expect(resultText({ kind: 'open', label: null })).toBe('Đã làm');
    expect(resultText(null)).toBe('Đã làm');
    expect(cellText({ status: 'none', runs: 0, result: null, review: false })).toBe('');
  });

  it('ô hẹp của bảng tiến độ: chữ ngắn và màu theo trạng thái', () => {
    const done = (result: ClassProgress['students'][number]['cells'][number]['result']) => ({ status: 'done' as const, runs: 1, result, review: false });
    expect(cellShort(done({ kind: 'scale', average: 83 }))).toBe('83');
    expect(cellShort(done({ kind: 'saved' }))).toBe('Đã lưu');
    expect(cellShort(done({ kind: 'open', label: 'third' }))).toBe('Đạt');
    expect(cellShort(done({ kind: 'open', label: 'practise' }))).toBe('Chưa đạt');
    expect(cellShort(done({ kind: 'open', label: 'notChecked' }))).toBe('Chưa chấm');
    expect(cellShort({ status: 'none', runs: 0, result: null, review: false })).toBe('–');
    expect(cellKind({ status: 'done', review: true })).toBe('review');
    // Đang làm lại dở dang mà lượt trước cần ôn thì vẫn là đã xong, cần ôn; chưa xong lần nào thì không phải cần ôn.
    expect(cellKind({ status: 'started', review: true })).toBe('started');
  });

  it('bài đã ẩn mà em từng làm vẫn hiện trong Lesson của nó', () => {
    const w = lessonsOf({ tasks: progress.tasks, attempts: [{ ...run, code: '60215', title: 'Cũ', review: false }] });
    expect(w.map((l) => [l.lesson, l.tasks.map((t) => t.code)])).toEqual([[1, ['60211', '60212', '60215']], [2, ['60221']]]);
  });

  it('ô bắt đầu như công thức bị vô hiệu; dấu phẩy, nháy kép, xuống dòng được bọc', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    for (const s of ['+1', '-1', '@SUM(A1)', '  =1', '\t=1']) expect(csvCell(s).replace(/^"/, '').startsWith("'"), s).toBe(true);
    expect(csvCell('Nguyễn, An')).toBe('"Nguyễn, An"');
    expect(csvCell('Nguyễn An')).toBe('Nguyễn An');
    const text = progressCsv(progress);
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text.slice(1).split('\r\n')).toEqual(['Họ tên,Tên đăng nhập,60211,60212,60221', 'Nguyễn An,an,4/5 đúng ngay,Giữ bài chưa đạt,Đang dở', '']);
  });
});
