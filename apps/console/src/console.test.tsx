// @vitest-environment happy-dom
import type { Me } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountState, matches } from './accounts/labels';
import { phoneOk } from './accounts/ProfileFields';
import type { TaskRow } from '@gsec/content/private';
import { ApiError, type Account, type Api } from './app/apiClient';
import { App } from './app/App';
import { Crash } from './app/Crash';
import { errorText, fill, tempPassword } from './app/ui';
import { changeErrorText, loginErrorText } from './session/Auth';

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '#/');
  localStorage.clear();
});

const admin: Me = { id: 'a1', username: 'quantri', role: 'admin', displayName: null, mustChangePassword: false, totpRequired: false };
const acc = (over: Partial<Account>): Account => ({
  id: 's1',
  role: 'student',
  username: 'an',
  email: null,
  status: 'active',
  mustChangePassword: true,
  totpEnabled: false,
  fullName: 'Nguyễn An',
  phoneEnd: null,
  zaloConsentAt: null,
  recordingConsentAt: null,
  createdAt: 0,
  ...over,
});
const task = (over: Partial<TaskRow>): TaskRow => ({
  id: 't1',
  code: '60113',
  title: 'School things',
  formId: 'choose.matrix',
  status: 'published',
  archived: false,
  optional: false,
  version: 1,
  draft: false,
  provisional: true,
  needsReview: false,
  issues: [],
  ...over,
});

function fakeApi(over: Partial<Api> = {}): Api {
  return {
    me: vi.fn().mockResolvedValue(admin),
    login: vi.fn().mockResolvedValue(admin),
    logout: vi.fn().mockResolvedValue({ ok: true }),
    changePassword: vi.fn().mockResolvedValue(admin),
    totpSetup: vi.fn().mockResolvedValue({ secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/GSEC%3Aquantri' }),
    totpEnable: vi.fn().mockResolvedValue({ ok: true }),
    accounts: vi.fn().mockResolvedValue({ accounts: [acc({}), acc({ id: 'a1', role: 'admin', username: 'quantri', fullName: null, totpEnabled: true, mustChangePassword: false })] }),
    createAccount: vi.fn().mockResolvedValue({ id: 'n1' }),
    updateProfile: vi.fn().mockResolvedValue({ ok: true }),
    classes: vi.fn().mockResolvedValue({ classes: [] }),
    resetPassword: vi.fn().mockResolvedValue({ ok: true }),
    setStatus: vi.fn().mockResolvedValue({ ok: true }),
    tasks: vi.fn().mockResolvedValue({ tasks: [task({}), task({ id: 't2', code: '60115', status: 'draft', issues: [{ level: 'error', path: 'body', message: 'Thiếu câu mẫu' }] })], units: [], lessons: [] }),
    publish: vi.fn().mockResolvedValue({ ok: true }),
    unpublish: vi.fn().mockResolvedValue({ ok: true }),
    monitor: vi.fn().mockResolvedValue({ problems: 0 }),
    ...over,
  } as Api;
}

/** Mở Console ngay ở một địa chỉ, như khi F5. */
function open(api: Api, hash = '#/') {
  history.replaceState(null, '', hash);
  render(<App api={api} />);
}
const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));
/** Mở menu ⋯ của một dòng rồi bấm một việc. */
function pick(row: string, item: string) {
  fireEvent.click(screen.getByRole('button', { name: `Việc khác: ${row}` }));
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
}

describe('chữ và lỗi', () => {
  it('câu báo lỗi theo mã lỗi API', () => {
    expect(errorText(new ApiError(0, 'offline'))).toMatch(/kết nối/);
    expect(errorText(new ApiError(409, 'conflict', { issues: ['a', 'b'] }))).toBe('Chưa xuất bản được: a; b');
    expect(errorText(new ApiError(409, 'conflict'))).toMatch(/trùng/);
    expect(errorText(new ApiError(400, 'weak_password'))).toMatch(/quá ngắn/);
    expect(errorText(new ApiError(400, 'invalid'))).toMatch(/hợp lệ/);
    expect(errorText(new ApiError(403, 'forbidden'))).toMatch(/quyền/);
    expect(errorText(new Error('x'))).toMatch(/lỗi/);
    expect(loginErrorText(new ApiError(401, 'invalid_login'))).toMatch(/chưa đúng/);
    expect(loginErrorText(new ApiError(401, 'invalid_totp'))).toMatch(/Mã xác thực/);
    expect(loginErrorText(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/2 phút/);
    expect(changeErrorText(new ApiError(401, 'invalid_login'))).toMatch(/tạm chưa đúng/);
    expect(changeErrorText(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/2 phút/);
    expect(changeErrorText(new ApiError(400, 'weak_password', { problems: ['same'] }))).toMatch(/khác/);
    expect(changeErrorText(new ApiError(400, 'weak_password', { problems: ['common'] }))).toMatch(/12 ký tự/);
    expect(tempPassword(16)).toMatch(/^[a-hj-km-np-z2-9]{16}$/);
    expect(fill('{x}', {})).toBe('{x}');
  });
});

describe('màn báo lỗi', () => {
  it('báo lỗi và cho tải lại trang', () => {
    const onReload = vi.fn();
    render(<Crash onReload={onReload} />);
    expect(screen.getByRole('alert').textContent).toMatch(/Trang quản lý gặp lỗi/);
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại trang' }));
    expect(onReload).toHaveBeenCalledOnce();
  });
});

describe('đăng nhập Admin', () => {
  it('đòi mã TOTP khi tài khoản đã bật; học sinh bị chặn', async () => {
    const login = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(401, 'totp_required'))
      .mockRejectedValueOnce(new ApiError(401, 'invalid_totp'))
      .mockResolvedValueOnce({ ...admin, role: 'student' })
      .mockResolvedValueOnce(admin);
    const api = fakeApi({ me: vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')), login });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Đăng nhập' });
    fireEvent.change(screen.getByLabelText('Tên đăng nhập hoặc email'), { target: { value: 'quantri' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'mat-khau-dai-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    const code = await screen.findByLabelText('Mã xác thực 6 số');
    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByText(/Mã xác thực chưa đúng/);
    expect(login).toHaveBeenLastCalledWith('quantri', 'mat-khau-dai-123', '123456');
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByText(/app học sinh/);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByRole('heading', { name: /^Kho Task/ });
  });

  it('mật khẩu tạm → đổi mật khẩu → bật TOTP → công cụ', async () => {
    const api = fakeApi({
      me: vi.fn().mockResolvedValue({ ...admin, mustChangePassword: true }),
      changePassword: vi.fn().mockRejectedValueOnce(new ApiError(401, 'invalid_login')).mockResolvedValue({ ...admin, totpRequired: true }),
      totpEnable: vi.fn().mockRejectedValueOnce(new ApiError(400, 'invalid_totp')).mockResolvedValue({ ok: true }),
    });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Đổi mật khẩu' });
    fireEvent.change(screen.getByLabelText('Mật khẩu tạm'), { target: { value: 'tam' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu mới (ít nhất 12 ký tự)'), { target: { value: 'ngan' } });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu mới'), { target: { value: 'ngan2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/chưa khớp/);
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu mới'), { target: { value: 'ngan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/cần ít nhất 12/);
    for (const l of ['Mật khẩu mới (ít nhất 12 ký tự)', 'Nhập lại mật khẩu mới']) fireEvent.change(screen.getByLabelText(l), { target: { value: 'mat-khau-moi-dai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/tạm chưa đúng/);
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByRole('heading', { name: 'Bật xác thực hai bước' });
    fireEvent.click(screen.getByRole('button', { name: 'Lấy khóa thiết lập' }));
    expect(await screen.findByText('JBSW Y3DP EHPK 3PXP')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Mã xác thực 6 số'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bật xác thực' }));
    await screen.findByText(/Kiểm tra giờ/);
    fireEvent.click(screen.getByRole('button', { name: 'Bật xác thực' }));
    await screen.findByRole('heading', { name: /^Kho Task/ });
  });

  it('giáo viên vào thẳng Lớp của tôi, không có công cụ Admin; đăng xuất', async () => {
    const api = fakeApi({ me: vi.fn().mockResolvedValue({ ...admin, role: 'teacher' }) });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Lớp của tôi' });
    expect(screen.queryByRole('link', { name: 'Kho Task' })).toBeNull();
    expect(api.accounts).not.toHaveBeenCalled();
    expect(api.monitor).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    await screen.findByRole('heading', { name: 'Đăng nhập' });
    expect(location.hash).toBe('#/');
  });

  it('mất mạng hoặc máy chủ lỗi thì hiện màn Thử lại, không đòi đăng nhập; vào lại đúng trang', async () => {
    const me = vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockRejectedValueOnce(new ApiError(503, 'http')).mockResolvedValue(admin);
    open(fakeApi({ me }), '#/tai-khoan');
    await screen.findByRole('heading', { name: 'Chưa kết nối được máy chủ' });
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(me).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('heading', { name: 'Đăng nhập' })).toBeNull();
    fireEvent(window, new Event('online'));
    await screen.findByRole('heading', { name: 'Tài khoản' });
  });

  it('phiên học sinh (cookie dev dùng chung cổng) không vào console', async () => {
    render(<App api={fakeApi({ me: vi.fn().mockResolvedValue({ ...admin, role: 'student' }) })} />);
    await screen.findByRole('heading', { name: 'Đăng nhập' });
  });
});

describe('tài khoản', () => {
  it('tạo học sinh: lỗi báo ngay trong hộp; mật khẩu tạm ở hộp riêng, chỉ mất khi bấm đóng', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
    const api = fakeApi({ createAccount: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict')).mockResolvedValue({ id: 'n1' }) });
    open(api, '#/tai-khoan');
    await screen.findByText('Nguyễn An');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    const form = await dialog('Tạo tài khoản');
    fireEvent.change(form.getByLabelText(/^Tên đăng nhập/), { target: { value: 'Binh' } });
    fireEvent.change(form.getByLabelText('Họ tên học sinh'), { target: { value: 'Trần Bình' } });
    fireEvent.click(form.getByRole('button', { name: 'Tạo tài khoản' }));
    await form.findByText(/trùng/);
    fireEvent.click(form.getByRole('button', { name: 'Tạo tài khoản' }));
    const pw = await dialog('Mật khẩu tạm');
    expect(screen.queryByRole('dialog', { name: 'Tạo tài khoản' })).toBeNull();
    expect(pw.getByText('binh')).toBeTruthy();
    expect(api.createAccount).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'student', username: 'Binh', fullName: 'Trần Bình' }));
    const sent = vi.mocked(api.createAccount).mock.lastCall?.[0].tempPassword as string;
    expect(pw.getByText(sent)).toBeTruthy();
    fireEvent.click(pw.getByRole('button', { name: 'Sao chép' }));
    await pw.findByText('Đã sao chép mật khẩu tạm.');
    expect(writeText).toHaveBeenCalledWith(sent);
    // Trình duyệt tự đóng hộp (Esc nhiều lần): hộp vẫn còn.
    fireEvent(screen.getByRole('dialog', { name: 'Mật khẩu tạm' }), new Event('close'));
    expect(screen.getByText(sent)).toBeTruthy();
    fireEvent.click(pw.getByRole('button', { name: 'Tôi đã gửi, đóng lại' }));
    expect(screen.queryByText(sent)).toBeNull();
  });

  it('đổi vai trò thì đổi ô; số phụ huynh sai thì nút khóa', async () => {
    const api = fakeApi();
    open(api, '#/tai-khoan');
    await screen.findByText('Nguyễn An');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    const form = await dialog('Tạo tài khoản');
    fireEvent.click(form.getByRole('button', { name: 'Giáo viên' }));
    expect(form.getByLabelText('Họ tên giáo viên')).toBeTruthy();
    expect(form.queryByLabelText('Số điện thoại phụ huynh')).toBeNull();
    fireEvent.click(form.getByRole('button', { name: 'Học sinh' }));
    fireEvent.change(form.getByLabelText(/^Tên đăng nhập/), { target: { value: 'chi' } });
    fireEvent.change(form.getByLabelText('Số điện thoại phụ huynh'), { target: { value: '09123456789' } });
    const button = form.getByRole('button', { name: 'Tạo tài khoản' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(form.getByText(/gồm 10 số/)).toBeTruthy();
    fireEvent.change(form.getByLabelText('Số điện thoại phụ huynh'), { target: { value: '0912345678' } });
    fireEvent.click(form.getByLabelText('Phụ huynh đồng ý nhận tin Zalo'));
    fireEvent.click(button);
    await dialog('Mật khẩu tạm');
    expect(api.createAccount).toHaveBeenLastCalledWith(expect.objectContaining({ parentPhone: '0912345678', zaloConsent: true, recordingConsent: false }));
  });

  it('đặt lại mật khẩu, khóa có hỏi; mở khóa không hỏi; không tự khóa mình', async () => {
    const locked = acc({ id: 's2', username: 'chi', fullName: 'Lê Chi', status: 'disabled' });
    const api = fakeApi({ accounts: vi.fn().mockResolvedValue({ accounts: [acc({}), locked, acc({ id: 'a1', role: 'admin', username: 'quantri', fullName: null, mustChangePassword: false })] }) });
    open(api, '#/tai-khoan');
    await screen.findByText('Nguyễn An');
    pick('an', 'Đặt lại mật khẩu');
    fireEvent.click((await dialog('Đặt lại mật khẩu')).getByRole('button', { name: 'Hủy' }));
    expect(api.resetPassword).not.toHaveBeenCalled();
    pick('an', 'Đặt lại mật khẩu');
    fireEvent.click((await dialog('Đặt lại mật khẩu')).getByRole('button', { name: 'Đặt lại mật khẩu' }));
    fireEvent.click((await dialog('Mật khẩu tạm')).getByRole('button', { name: 'Tôi đã gửi, đóng lại' }));
    expect(api.resetPassword).toHaveBeenCalledWith('s1', expect.stringMatching(/^[a-z2-9]{10}$/));
    expect(screen.queryByRole('dialog')).toBeNull();
    pick('an', 'Khóa tài khoản');
    fireEvent.click((await dialog('Khóa tài khoản')).getByRole('button', { name: 'Khóa tài khoản' }));
    await screen.findByText('Đã khóa "an".');
    expect(api.setStatus).toHaveBeenLastCalledWith('s1', 'disabled');
    pick('chi', 'Mở khóa');
    await screen.findByText('Đã mở khóa "chi".');
    expect(api.setStatus).toHaveBeenLastCalledWith('s2', 'active');
    fireEvent.click(screen.getByRole('button', { name: 'Việc khác: quantri' }));
    expect(screen.getAllByRole('menuitem').map((x) => x.textContent)).toEqual(['Đặt lại mật khẩu']);
    expect(screen.getByText('Chưa bật xác thực hai bước')).toBeTruthy();
  });
});

describe('hồ sơ và tìm tài khoản', () => {
  it('trạng thái gộp; tìm không cần dấu, lọc theo vai trò', async () => {
    expect(accountState(acc({ status: 'disabled' })).text).toBe('Đã khóa');
    expect(accountState(acc({})).text).toBe('Chờ đổi mật khẩu tạm');
    expect(accountState(acc({ mustChangePassword: false })).text).toBe('Đang dùng');
    const a = acc({ fullName: 'Đỗ Văn Ân' });
    expect(matches(a, 'do van an', '')).toBe(true);
    expect(matches(a, 'AN', 'student')).toBe(true);
    expect(matches(a, '', 'teacher')).toBe(false);
    expect(matches(a, 'binh', '')).toBe(false);
    expect(['0912345678', '+84 912 345 678', '091-234-5678'].every(phoneOk)).toBe(true);
    expect(phoneOk('12345')).toBe(false);
    open(fakeApi(), '#/tai-khoan');
    await screen.findByText('Nguyễn An');
    fireEvent.click(screen.getByRole('button', { name: 'Admin 1' }));
    expect(screen.queryByText('Nguyễn An')).toBeNull();
    fireEvent.change(screen.getByLabelText('Tìm tài khoản'), { target: { value: 'xyz' } });
    expect(screen.getByText('Không có tài khoản nào khớp.')).toBeTruthy();
  });

  it('sửa hồ sơ: số cũ chỉ hiện 3 số cuối, để trống là giữ, đánh dấu Xóa là xóa; lưu lỗi thì hộp còn đó', async () => {
    const api = fakeApi({
      accounts: vi.fn().mockResolvedValue({ accounts: [acc({ phoneEnd: '678', zaloConsentAt: 5 })] }),
      updateProfile: vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue({ ok: true }),
    });
    open(api, '#/tai-khoan');
    expect((await screen.findByText('…678')).parentElement?.textContent).toBe('…678Zalo');
    fireEvent.click(screen.getByRole('button', { name: 'Sửa hồ sơ an' }));
    const form = await dialog('Hồ sơ an');
    expect(form.getByPlaceholderText('Đang lưu: …678')).toBeTruthy();
    fireEvent.change(form.getByLabelText('Họ tên'), { target: { value: 'Nguyễn Văn An' } });
    fireEvent.click(form.getByLabelText('Phụ huynh đồng ý lưu ghi âm'));
    fireEvent.click(form.getByRole('button', { name: 'Lưu thay đổi' }));
    await form.findByText(/Chưa kết nối/);
    fireEvent.click(form.getByRole('button', { name: 'Lưu thay đổi' }));
    await screen.findByText('Đã lưu hồ sơ "an".');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.updateProfile).toHaveBeenLastCalledWith('s1', { fullName: 'Nguyễn Văn An', zaloConsent: true, recordingConsent: true });
    fireEvent.click(screen.getByRole('button', { name: 'Nguyễn An' }));
    const again = await dialog('Hồ sơ an');
    fireEvent.click(again.getByLabelText('Xóa số đang lưu'));
    fireEvent.click(again.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(api.updateProfile).toHaveBeenLastCalledWith('s1', { fullName: 'Nguyễn An', parentPhone: null, zaloConsent: true, recordingConsent: false }));
  });
});

describe('Kho Task', () => {
  it('xuất bản bài nháp, gỡ xuất bản có xác nhận, xem lỗi kiểm, báo lỗi khi bị chặn', async () => {
    window.confirm = vi.fn().mockReturnValue(true);
    const api = fakeApi({ monitor: vi.fn().mockResolvedValue({ problems: 3 }), publish: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict', { issues: ['Thiếu câu mẫu'] })).mockResolvedValue({ ok: true }) });
    render(<App api={api} />);
    await screen.findByText('Kho Task (2 bài, 1 đã xuất bản)');
    await screen.findByRole('link', { name: 'Giám sát 3 báo lỗi chưa xử lý' });
    fireEvent.click(screen.getByRole('button', { name: '1 lỗi' }));
    expect(screen.getByText('Thiếu câu mẫu')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Xuất bản' }));
    await screen.findByText('60115: Chưa xuất bản được: Thiếu câu mẫu');
    fireEvent.click(screen.getByRole('button', { name: 'Xuất bản' }));
    await screen.findByText('60115: đã xuất bản.');
    fireEvent.click(screen.getByRole('button', { name: 'Gỡ xuất bản' }));
    await waitFor(() => expect(api.unpublish).toHaveBeenCalledWith('t1'));
  });
});
