// Console tối thiểu trên máy tính (Kế hoạch v2 12.1.3 mục 5): nút 36/28, tạo tài khoản, xuất bản, axe.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E } from './accounts';
import { CONSOLE, STUDENT, login } from './helpers';

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
}

async function heights(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.g-btn, .field input, .field select, .in, .tab')]
      .filter((b) => b.getBoundingClientRect().height > 0)
      .map((b) => ({ h: Math.round(b.getBoundingClientRect().height), what: `${b.className} "${(b.textContent ?? '').trim().slice(0, 20)}"` })),
  );
}

test('Admin: mở Kho Task trước, tạo học sinh, học sinh đăng nhập bị buộc đổi mật khẩu; xuất bản / gỡ xuất bản; nút 36/28; axe', async ({ page, browser }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await expect(page.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await expect(page.getByRole('heading', { name: 'Tài khoản' })).toBeVisible();
  await expect(page.getByRole('row')).not.toHaveCount(0);
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);

  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  const form = page.getByRole('dialog', { name: 'Tạo tài khoản' });
  await form.getByLabel('Họ tên học sinh').fill('Học sinh mới');
  await form.getByLabel(/^Tên đăng nhập/).fill('e2e-tao-moi');
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);
  await form.getByRole('button', { name: 'Tạo tài khoản' }).click();
  // Mật khẩu tạm chỉ mất khi bấm nút đóng: Esc không có tác dụng.
  const box = page.getByRole('dialog', { name: 'Mật khẩu tạm' });
  const temp = (await box.locator('.temppw code').textContent()) as string;
  expect(temp).toMatch(/^[a-z0-9]{10}$/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(box).toBeVisible();
  await axe(page);
  await box.getByRole('button', { name: 'Tôi đã gửi, đóng lại' }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByRole('row').filter({ hasText: 'e2e-tao-moi' })).toContainText('Chờ đổi mật khẩu tạm');
  // F5 về đúng trang đang xem, không phải trang mở đầu.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tài khoản' })).toBeVisible();

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const student = await ctx.newPage();
  await login(student, 'e2e-tao-moi', temp, STUDENT);
  await expect(student.getByRole('heading', { name: 'New password' })).toBeVisible();
  await ctx.close();

  await page.getByRole('link', { name: 'Kho Task' }).click();
  await expect(page.getByText(/Kho Task \(47 bài, 47 đã xuất bản\)/)).toBeVisible();
  page.on('dialog', (d) => void d.accept());
  const row = page.getByRole('row').filter({ hasText: '60113' });
  await row.getByRole('button', { name: 'Gỡ xuất bản', exact: true }).click();
  await expect(page.getByText('60113: đã gỡ xuất bản.')).toBeVisible();
  await row.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText('60113: đã xuất bản.')).toBeVisible();
  // Bản dev xuất bản được cả lời sửa AI nháp (Q3 của GĐ3); ở đây giả lập câu trả lời của staging để xem lời báo.
  await page.route('**/api/admin/tasks/*/publish', (r) => r.fulfill({ status: 409, json: { error: 'conflict', issues: ['Lời sửa còn là AI nháp, cần duyệt.'] } }));
  const draft = page.getByRole('row').filter({ hasText: '60115' });
  await draft.getByRole('button', { name: 'Gỡ xuất bản', exact: true }).click();
  await expect(page.getByText('60115: đã gỡ xuất bản.')).toBeVisible();
  await draft.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText(/60115: Chưa xuất bản được/)).toBeVisible();
  // Trả 60115 về đã xuất bản: báo cáo Lesson 1 ở các spec sau đếm đủ mã.
  await page.unroute('**/api/admin/tasks/*/publish');
  await draft.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText('60115: đã xuất bản.')).toBeVisible();
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);
});

test('màn cảm ứng: nút trong dòng bảng cao 36px; iPad dọc cột trái chỉ còn icon', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true })).newPage();
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  const edit = page.getByRole('button', { name: `Sửa hồ sơ ${E2E.student.username}`, exact: true });
  await expect(edit).toBeVisible();
  expect((await edit.boundingBox())?.height).toBe(36);
  expect((await page.locator('.side').boundingBox())?.width).toBe(56);
  await axe(page);
  await page.context().close();
});

test('mất mạng lúc mở trang: có nút Thử lại, không bị đưa về đăng nhập', async ({ page }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await expect(page.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
  await page.route('**/api/me', (r) => r.abort());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Chưa kết nối được máy chủ' })).toBeVisible();
  await axe(page);
  await page.unroute('**/api/me');
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
});
