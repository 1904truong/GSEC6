// Ảnh App học sinh ở bốn khổ (điện thoại, iPad dọc, iPad ngang, máy tính) để chủ dự án duyệt. Chỉ chạy khi có E2E_ALBUM:
//   $env:E2E_ALBUM="0.5.42"; pnpm e2e album.spec.ts --project=mobile
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { ROOT } from '../tools/lib/content';
import { E2E } from './accounts';
import { STUDENT, lastTask, login, send } from './helpers';

const NAME = process.env.E2E_ALBUM ?? '';
test.skip(!NAME, 'Chỉ chụp khi có E2E_ALBUM');

const SIZES = {
  'dien-thoai': { width: 375, height: 812 },
  'ipad-doc': { width: 768, height: 1024 },
  'ipad-ngang': { width: 1024, height: 768 },
  'may-tinh': { width: 1440, height: 900 },
};

for (const [size, viewport] of Object.entries(SIZES)) {
  test(`chụp ${size}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const out = join(ROOT, 'Tài liệu', 'docs', `Ảnh ${NAME}`);
    mkdirSync(out, { recursive: true });
    const shot = (file: string) => page.screenshot({ path: join(out, `${size}-${file}.png`), animations: 'disabled' });
    const side = page.locator('.side');
    const wide = viewport.width >= 1024;
    /** Mở một mục ở cột trái, hoặc ở menu ☰ khi không có cột trái. */
    const item = async (name: string | RegExp) => {
      if (!wide) await page.getByRole('button', { name: /^Menu/ }).click();
      await (wide ? side : page.locator('.menu__box')).getByRole('button', { name }).click();
    };
    const back = () => page.getByRole('button', { name: 'Về Coach' }).click();

    await page.goto(STUDENT);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await shot('01-dang-nhap');
    await login(page, E2E.student.username, E2E.student.password);
    await expect(page.getByRole('button', { name: 'Nhập mã lớp' })).toBeVisible();
    if (wide) await expect(side.getByRole('button', { name: /^Lesson 1,/ })).toBeVisible();
    await shot('02-mo-app');
    if (!wide) {
      await page.getByRole('button', { name: /^Menu/ }).click();
      await shot('03-menu');
      await page.keyboard.press('Escape');
    }
    await item(/sửa hồ sơ$/);
    await expect(page.getByRole('dialog')).toBeVisible();
    await shot('04-ho-so');
    await page.keyboard.press('Escape');
    await item(/^Kết quả của em/);
    await expect(page.getByRole('button', { name: 'Về Coach' })).toBeVisible();
    await expect(page.getByText('Từng Lesson')).toBeVisible();
    await shot('05-ket-qua');
    await back();
    await page.getByRole('button', { name: 'Nhập mã lớp' }).click();
    await expect(page.getByRole('button', { name: 'Về Coach' })).toBeVisible();
    await expect(page.getByText('Em chưa vào lớp nào')).toBeVisible();
    await shot('06-lop-hoc');
    await back();
    await page.getByRole('button', { name: 'Enter code' }).first().click();
    await expect(page.locator('.g-keypad')).toBeVisible();
    await shot('07-keypad');
    await page.keyboard.press('Escape');
    await send(page, '60152');
    await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
    await shot('08-lam-bai');
    await send(page, '60113');
    await expect(page.getByRole('button', { name: 'Switch' }).last()).toBeVisible();
    await shot('09-hoi-doi-bai');

    await page.route('**/api/tasks', (r) => r.abort());
    await page.reload();
    await expect(page.getByText("can't reach the server")).toBeVisible();
    await shot('10-khong-tai-duoc-bai');
    await page.route('**/api/me', (r) => r.abort());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Chưa kết nối được máy chủ' })).toBeVisible();
    await shot('11-mat-ket-noi');
    await context.close();
  });
}
