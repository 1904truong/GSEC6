// Ảnh trang Quản lý (Console) ở bốn khổ để chủ dự án duyệt. Chỉ chạy khi có E2E_ALBUM:
//   $env:E2E_ALBUM="0.5.43"; pnpm e2e album-console.spec.ts --project=desktop
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Browser, type BrowserContextOptions } from '@playwright/test';
import { ROOT } from '../tools/lib/content';
import { E2E } from './accounts';
import { CONSOLE, login, newClass } from './helpers';

const NAME = process.env.E2E_ALBUM ?? '';
test.skip(!NAME, 'Chỉ chụp khi có E2E_ALBUM');

const touch = { hasTouch: true, isMobile: true };
const SIZES: Record<string, BrowserContextOptions> = {
  'may-tinh': { viewport: { width: 1440, height: 900 } },
  'ipad-ngang': { viewport: { width: 1024, height: 768 }, ...touch },
  'ipad-doc': { viewport: { width: 768, height: 1024 }, ...touch },
  'dien-thoai': { viewport: { width: 375, height: 812 }, ...touch },
};

/** Học sinh vào lớp bằng mã; `start` là mã mở ra rồi để dở. */
async function join6A(browser: Browser, who: { username: string; password: string }, code: string, start?: string) {
  const page = await (await browser.newContext()).newPage();
  await login(page, who.username, who.password);
  await expect(page.getByRole('textbox', { name: 'Enter a 5-digit task code…' })).toBeVisible();
  const post = (path: string, body: object) =>
    page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
  expect(await post('/api/my/classes/join', { code })).toBe(200);
  if (start) expect(await post('/api/attempts', { code: start, reset: false })).toBe(200);
  await page.context().close();
}

test.beforeAll(async ({ browser }) => {
  if (!NAME) return;
  const gv = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await login(gv, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  const code = await newClass(gv, '6A Trường Nguyễn Du');
  await join6A(browser, E2E.student, code);
  await join6A(browser, E2E.member, code, '60121');
  await join6A(browser, E2E.reporter, code);
  await newClass(gv, '6B');
  await gv.context().close();
});

for (const [size, options] of Object.entries(SIZES)) {
  test(`chụp Console ${size}`, async ({ browser }) => {
    const out = join(ROOT, 'Tài liệu', 'docs', `Ảnh ${NAME}`);
    mkdirSync(out, { recursive: true });
    const phone = size === 'dien-thoai';
    const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const shot = async (file: string) => {
      // Trang không được tràn ngang ở khổ nào.
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), file).toBeLessThanOrEqual(0);
      await page.screenshot({ path: join(out, `console-${size}-${file}.png`), animations: 'disabled' });
    };

    await page.goto(CONSOLE);
    await expect(page.getByLabel('Tên đăng nhập hoặc email')).toBeVisible();
    await shot('01-dang-nhap');
    await login(page, E2E.teacher.username, E2E.teacher.password, CONSOLE);
    await expect(page.getByText(/^Trung bình xong/).first()).toBeVisible();
    await shot('02-lop-cua-toi');
    if (phone) {
      await page.getByRole('button', { name: 'Mở menu' }).click();
      await shot('03-menu');
      await page.keyboard.press('Escape');
    }
    await page.locator('.klasses').getByRole('link', { name: '6B' }).click();
    await expect(page.getByRole('heading', { name: 'Lớp chưa có học sinh' })).toBeVisible();
    await shot('02b-lop-trong');
    await page.goBack();
    await page.locator('.klasses').getByRole('link', { name: /^6A/ }).click();
    await expect(page.getByRole('region', { name: 'Bảng tiến độ' })).toBeVisible();
    await shot('04-tien-do');
    await page.getByRole('button', { name: 'Lesson 1' }).click();
    await shot('05-tien-do-mo-lesson');
    await page.getByRole('link', { name: 'Học sinh', exact: true }).click();
    await expect(page.getByRole('link', { name: `Xem bài làm: ${E2E.member.fullName}` })).toBeVisible();
    await shot('06-hoc-sinh');
    await page.getByRole('button', { name: /^Việc khác/ }).last().click();
    await shot('07-menu-viec-khac');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Mời học sinh' }).click();
    await expect(page.getByRole('dialog', { name: 'Mời học sinh' })).toBeVisible();
    await shot('08-moi-hoc-sinh');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Câu sai nhiều' }).click();
    await expect(page.getByText('Đang tải…')).toHaveCount(0);
    await shot('09-cau-sai-nhieu');
    await page.getByRole('link', { name: 'Học sinh', exact: true }).click();
    await page.getByRole('link', { name: `Xem bài làm: ${E2E.reporter.fullName}` }).click();
    await expect(page.getByRole('button', { name: 'Xem bài 60111' })).toBeVisible();
    await shot('10-bai-lam');
    await page.getByRole('link', { name: 'Báo cáo' }).click();
    await expect(page.getByText(/mã bắt buộc/)).toBeVisible();
    await shot('11-bao-cao');
    await page.route('**/api/me', (r) => r.abort());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Chưa kết nối được máy chủ' })).toBeVisible();
    await shot('12-mat-ket-noi');
    await context.close();

    const ad = await browser.newContext({ ...options, reducedMotion: 'reduce' });
    const admin = await ad.newPage();
    const adminShot = (file: string) => admin.screenshot({ path: join(out, `console-${size}-${file}.png`), animations: 'disabled' });
    await login(admin, E2E.admin.username, E2E.admin.password, CONSOLE);
    await expect(admin.getByRole('button', { name: 'Soạn 60111' })).toBeVisible();
    await adminShot('13-kho-task');
    const go = async (name: string) => {
      if (phone) await admin.getByRole('button', { name: 'Mở menu' }).click();
      await admin.getByRole('link', { name, exact: true }).click();
      await expect(admin.getByText('Đang tải…')).toHaveCount(0);
    };
    await go('Tài khoản');
    await expect(admin.getByRole('button', { name: `Sửa hồ sơ ${E2E.member.username}` })).toBeVisible();
    await adminShot('14-tai-khoan');
    await admin.getByRole('button', { name: 'Tạo tài khoản' }).click();
    const form = admin.getByRole('dialog', { name: 'Tạo tài khoản' });
    await expect(form).toBeVisible();
    await adminShot('15-tao-tai-khoan');
    await form.getByLabel('Họ tên học sinh').fill('Phạm Gia Hân');
    await form.getByLabel(/^Tên đăng nhập/).fill(`anh-${size}`);
    await form.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await expect(admin.getByRole('dialog', { name: 'Mật khẩu tạm' })).toBeVisible();
    await adminShot('16-mat-khau-tam');
    await admin.getByRole('button', { name: 'Tôi đã gửi, đóng lại' }).click();
    await admin.getByRole('button', { name: `Sửa hồ sơ ${E2E.member.username}` }).click();
    await adminShot('17-sua-ho-so');
    await admin.keyboard.press('Escape');
    await go('Lớp học');
    await adminShot('18-moi-lop');
    for (const [n, name] of ['Task Form', 'Nội dung phụ', 'Cấu hình', 'Giám sát'].entries()) {
      await go(name);
      await adminShot(`${19 + n}-${['task-form', 'noi-dung-phu', 'cau-hinh', 'giam-sat'][n]}`);
    }
    await go('Kho Task');
    await admin.getByRole('button', { name: 'Soạn 60113' }).click();
    await expect(admin.locator('.preview__phone [data-testid="work-card"]')).toBeVisible();
    await adminShot('23-soan-bai');
    await ad.close();
  });
}
