// Học sinh tự sửa tên hiển thị và ảnh đại diện (Spec 10.4a mục 8, 15; bản 0.5.37).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, type Harness } from './helpers/api';

let h: Harness;
let an: { id: string; cookie: string };
let binh: { id: string; cookie: string };
let admin: { id: string; cookie: string };
const jpeg = (fill = 1) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, fill)]).toString('base64');
const save = (cookie: string, body: unknown) => h.call('POST', '/api/me/profile', { cookie, body });

beforeAll(async () => {
  h = await createHarness();
  const make = async (role: 'student' | 'teacher' | 'admin', name: string) => ({ id: await h.user(role, name, 'mat-khau-2026-a', { fullName: `Tên ${name}` }), cookie: (await h.login(name, 'mat-khau-2026-a')).cookie });
  an = await make('student', 'an');
  binh = await make('student', 'binh');
  admin = await make('admin', 'quantri');
});
beforeEach(() => h.resetLimiter());
afterAll(async () => h.dispose());

describe('tự sửa hồ sơ', () => {
  it('đổi tên: trả Me mới, giữ nguyên ảnh; nhật ký không ghi tên', async () => {
    const r = await save(an.cookie, { name: '  Nguyễn Văn An ' });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ displayName: 'Nguyễn Văn An', avatarAt: null });
    expect((await h.call('GET', '/api/me', { cookie: binh.cookie })).json.displayName).toBe('Tên binh');
    const log = await h.d1.prepare("SELECT actor_id AS a, detail AS d FROM audit_log WHERE action = 'account.profile'").all<{ a: string; d: string }>();
    expect(log.results).toHaveLength(1);
    expect(log.results[0]?.a).toBe(an.id);
    expect(log.results[0]?.d).not.toContain('Nguyễn');
  });

  it('họ tên Admin nhập không đổi theo; đặt lại đúng họ tên thì hết tên riêng', async () => {
    await save(an.cookie, { name: 'Bé An' });
    const list = (await h.call('GET', '/api/admin/accounts', { cookie: admin.cookie })).text;
    expect(list).toContain('Tên an');
    expect(list).not.toContain('Bé An');
    expect((await save(an.cookie, { name: 'Tên an' })).json.displayName).toBe('Tên an');
    expect(await h.d1.prepare('SELECT display_name AS n FROM user WHERE id = ?').bind(an.id).first('n')).toBeNull();
  });

  it('Admin học thử cũng đổi được tên hiện của mình', async () => {
    expect((await save(admin.cookie, { name: 'Quản trị' })).json.displayName).toBe('Quản trị');
  });

  it('ảnh: lưu, mở lại, đổi thì đè tệp cũ, xóa thì mất cả tệp', async () => {
    const first = await save(an.cookie, { name: 'An', avatar: jpeg(1) });
    expect(first.json.avatarAt).toBeGreaterThan(0);
    const img = await h.call('GET', '/api/me/avatar', { cookie: an.cookie });
    expect(img.status).toBe(200);
    expect(img.headers.get('Content-Type')).toBe('image/jpeg');
    expect(img.headers.get('Cache-Control')).toBe('no-store');
    await save(an.cookie, { name: 'An', avatar: jpeg(2) });
    expect([...h.files.keys()].filter((k) => k.startsWith('avatar/'))).toEqual([`avatar/${an.id}.jpg`]);
    expect(h.files.get(`avatar/${an.id}.jpg`)?.[10]).toBe(2);
    expect((await save(an.cookie, { name: 'An', avatar: null })).json.avatarAt).toBeNull();
    expect(h.files.has(`avatar/${an.id}.jpg`)).toBe(false);
    expect((await h.call('GET', '/api/me/avatar', { cookie: an.cookie })).status).toBe(404);
  });

  it('không xem được ảnh của người khác; chưa đăng nhập thì 401', async () => {
    await save(an.cookie, { name: 'An', avatar: jpeg() });
    expect((await h.call('GET', '/api/me/avatar', { cookie: binh.cookie })).status).toBe(404);
    expect((await h.call('GET', '/api/me/avatar')).status).toBe(401);
    expect((await h.call('POST', '/api/me/profile', { body: { name: 'X' } })).status).toBe(401);
  });

  it('không phải JPEG, quá lớn, tên trống hoặc quá dài thì 400 và không đổi gì', async () => {
    const before = (await h.call('GET', '/api/me', { cookie: binh.cookie })).json;
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(300)]).toString('base64');
    for (const body of [{ name: 'B', avatar: png }, { name: 'B', avatar: 'không phải base64' }, { name: 'B', avatar: Buffer.alloc(260_000, 1).toString('base64') }, { name: '  ' }, { name: 'x'.repeat(81) }]) {
      expect((await save(binh.cookie, body)).status).toBe(400);
    }
    expect((await h.call('GET', '/api/me', { cookie: binh.cookie })).json).toEqual(before);
    expect(h.files.has(`avatar/${binh.id}.jpg`)).toBe(false);
  });

  it('quá 30 lần một giờ thì 429', async () => {
    for (let i = 0; i < 30; i++) expect((await save(binh.cookie, { name: 'Bình' })).status).toBe(200);
    expect((await save(binh.cookie, { name: 'Bình' })).status).toBe(429);
  });
});
