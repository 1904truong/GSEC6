// @vitest-environment happy-dom
// Hộp Hồ sơ của em (Spec 10.4a mục 8, bản 0.5.37 và 0.5.38).
import type { Me, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { Face } from './app/Face';
import { Chat } from './chat/Chat';
import { ProfileDialog, profileError } from './profile/ProfileDialog';
import { shrinkPhoto } from './profile/photo';

// happy-dom không có canvas; việc cắt và thu nhỏ ảnh thử bằng tay (A23).
vi.mock('./profile/photo', () => ({ shrinkPhoto: vi.fn() }));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
beforeEach(() => {
  vi.mocked(shrinkPhoto).mockReset().mockResolvedValue('data:image/jpeg;base64,QUJD');
});
afterEach(cleanup);

const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'Nguyễn An', mustChangePassword: false, totpRequired: false };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (value: string) => fireEvent.change(screen.getByLabelText(/^Tên hiển thị/), { target: { value } });
const choose = () => fireEvent.change(document.querySelector('input[type=file]') as HTMLInputElement, { target: { files: [new File(['x'], 'anh.png', { type: 'image/png' })] } });

const show = (saveProfile: Api['saveProfile'] = vi.fn().mockResolvedValue(me), over: Partial<Me> = {}) => {
  const p = { onMe: vi.fn(), onClose: vi.fn(), onExpired: vi.fn() };
  render(<ProfileDialog api={{ saveProfile }} me={{ ...me, ...over }} {...p} />);
  return { ...p, saveProfile };
};

describe('Hồ sơ của em', () => {
  it('đổi tên thì chỉ gửi tên; tên đăng nhập không sửa được; lưu xong thì đóng', async () => {
    const saved = { ...me, displayName: 'Nguyễn Văn An' };
    const p = show(vi.fn().mockResolvedValue(saved));
    expect((screen.getByLabelText('Tên đăng nhập') as HTMLInputElement).readOnly).toBe(true);
    type('  Nguyễn Văn An ');
    press('Lưu thay đổi');
    await waitFor(() => expect(p.onClose).toHaveBeenCalledTimes(1));
    expect(p.saveProfile).toHaveBeenCalledWith({ name: 'Nguyễn Văn An' });
    expect(p.onMe).toHaveBeenCalledWith(saved);
  });

  it('không đổi gì thì đóng, không gọi máy chủ; tên trống thì không lưu được; Hủy thì bỏ thay đổi', () => {
    const p = show();
    press('Lưu thay đổi');
    expect(p.onClose).toHaveBeenCalledTimes(1);
    type('   ');
    expect((screen.getByRole('button', { name: 'Lưu thay đổi' }) as HTMLButtonElement).disabled).toBe(true);
    press('Hủy');
    press('Đóng hồ sơ');
    expect(p.onClose).toHaveBeenCalledTimes(3);
    expect(p.saveProfile).not.toHaveBeenCalled();
  });

  it('thêm ảnh: xem trước ngay, bỏ chọn được, lưu thì gửi phần base64', async () => {
    const p = show();
    expect(screen.queryByRole('button', { name: 'Xóa ảnh' })).toBeNull();
    choose();
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa ảnh' }));
    expect(document.querySelector('.face img')).toBeNull();
    choose();
    await screen.findByRole('button', { name: 'Đổi ảnh' });
    expect(document.querySelector('.face img')?.getAttribute('src')).toBe('data:image/jpeg;base64,QUJD');
    press('Lưu thay đổi');
    await waitFor(() => expect(p.saveProfile).toHaveBeenCalledWith({ name: 'Nguyễn An', avatar: 'QUJD' }));
  });

  it('xóa ảnh đã lưu thì gửi null', async () => {
    const p = show(undefined, { avatarAt: 5 });
    expect(document.querySelector('.face img')?.getAttribute('src')).toBe('/api/me/avatar?v=5');
    press('Xóa ảnh');
    press('Lưu thay đổi');
    await waitFor(() => expect(p.saveProfile).toHaveBeenCalledWith({ name: 'Nguyễn An', avatar: null }));
  });

  it('ảnh không mở được thì báo; lỗi mạng thì giữ hộp để thử lại; hết phiên thì về đăng nhập', async () => {
    vi.mocked(shrinkPhoto).mockRejectedValueOnce(new Error('photo'));
    const save = vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockRejectedValue(new ApiError(401, 'unauthenticated'));
    const p = show(save);
    choose();
    expect(await screen.findByText(/Không mở được ảnh này/)).toBeTruthy();
    type('Lê An');
    press('Lưu thay đổi');
    expect(await screen.findByText(/Chưa kết nối được máy chủ/)).toBeTruthy();
    expect(p.onClose).not.toHaveBeenCalled();
    press('Lưu thay đổi');
    await waitFor(() => expect(p.onExpired).toHaveBeenCalled());
    expect(profileError(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/Đợi 2 phút/);
    expect(profileError(new Error('x'))).toMatch(/Có lỗi/);
  });

  it('dấu ⓘ cạnh Tên đăng nhập: bấm mới hiện lời giải thích; phím Tab bỏ qua ô không sửa được', () => {
    show();
    const why = screen.getByText(/Admin đặt tên này/);
    const ask = screen.getByRole('button', { name: 'Vì sao không đổi được?' });
    expect(why.hidden).toBe(true);
    fireEvent.click(ask);
    expect(why.hidden).toBe(false);
    expect(ask.getAttribute('aria-expanded')).toBe('true');
    fireEvent.blur(ask);
    expect(why.hidden).toBe(true);
    expect(screen.getByLabelText('Tên đăng nhập').tabIndex).toBe(-1);
  });

  it('chưa có ảnh: hộp hồ sơ hiện hình người, thẻ tên hiện chữ cái', () => {
    show();
    expect(document.querySelector('.face--big svg')).toBeTruthy();
    cleanup();
    render(<Face name="Nguyễn An" src={null} />);
    expect(document.querySelector('.face')?.textContent).toBe('A');
  });

  it('ảnh đại diện tải hỏng thì về chữ cái', () => {
    render(<Face name="Nguyễn An" src="/api/me/avatar?v=1" />);
    fireEvent.error(document.querySelector('.face img') as HTMLImageElement);
    expect(document.querySelector('.face')?.textContent).toBe('A');
  });

  it('trong chat: mở từ thẻ tên ở menu ☰, lưu xong thì lời chào theo tên mới', async () => {
    const list: TaskList = { grade: 6, unit: 1, unitName: null, tasks: [] };
    const api = {
      current: vi.fn().mockResolvedValue(null),
      tasks: vi.fn().mockResolvedValue(list),
      classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }),
      saveProfile: vi.fn().mockResolvedValue({ ...me, displayName: 'Trần Bình' }),
    } as unknown as Api;
    const Host = () => {
      const [who, setWho] = useState(me);
      return <Chat api={api} me={who} onMe={setWho} onSignOut={vi.fn()} onExpired={vi.fn()} />;
    };
    render(<Host />);
    press('Menu');
    press('Nguyễn An, sửa hồ sơ');
    type('Trần Bình');
    press('Lưu thay đổi');
    await waitFor(() => expect(document.querySelector('dialog')).toBeNull());
    expect(document.querySelector('.welcome__title')?.textContent).toContain('Trần Bình');
  });
});
