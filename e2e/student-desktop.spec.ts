// App học sinh theo cỡ màn (Spec 5.1): điện thoại một cột 480px, iPad dọc 720px, máy tính và iPad ngang có cột trái.
import { expect, test } from '@playwright/test';
import { E2E } from './accounts';
import { lastTask, login, send } from './helpers';

const IPAD_PORTRAIT = { width: 768, height: 1024 };
const IPAD_LANDSCAPE = { width: 1024, height: 700 };

test('bề rộng cột chat theo cỡ màn; card thẳng mép với lời Coach', async ({ page }, testInfo) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60152');
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  const column = (await page.locator('.chat__inner').boundingBox())?.width ?? 0;
  expect(column).toBeLessThanOrEqual(testInfo.project.name === 'desktop' ? 720 : 480);
  const bubble = await page.locator('.g-bubble--coach').last().boundingBox();
  const card = await lastTask(page).getByTestId('work-card').boundingBox();
  expect(Math.abs((card?.x ?? 0) - (bubble?.x ?? 99))).toBeLessThanOrEqual(1);
});

test('màn rộng: cột trái cạnh khung chat, màn phủ khớp khung, trang không cuộn', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Điện thoại không có cột trái.');
  await login(page, E2E.student.username, E2E.student.password);
  const side = page.locator('.side');
  const frame = page.locator('.frame');
  await expect(side).toBeVisible();
  await expect(page.getByRole('button', { name: /^Menu/ })).toHaveCount(0);
  for (const size of [page.viewportSize(), IPAD_LANDSCAPE]) {
    if (!size) throw new Error('không đo được');
    await page.setViewportSize(size);
    const [s, f] = [await side.boundingBox(), await frame.boundingBox()];
    if (!s || !f) throw new Error('không đo được');
    expect(f.x).toBeGreaterThanOrEqual(s.x + s.width - 1);
    expect(size.width - (f.x + f.width)).toBeGreaterThanOrEqual(15.5);
    expect(await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth])).toEqual([0, 0]);
    await side.getByRole('button', { name: 'Báo lỗi' }).click();
    const sheet = await page.locator('.sheet').boundingBox();
    for (const k of ['x', 'y', 'width', 'height'] as const) expect(Math.abs((sheet?.[k] ?? 0) - f[k])).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: 'Về Coach' }).click();
  }
  await side.getByRole('button', { name: /^Lesson 1,/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('iPad dọc: một cột 720px, còn nút ☰, không có cột trái', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Chỉ cần đo một lần.');
  await page.setViewportSize(IPAD_PORTRAIT);
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByRole('button', { name: /^Menu/ })).toBeVisible();
  await expect(page.locator('.side')).toHaveCount(0);
  const box = await page.locator('.frame').boundingBox();
  if (!box) throw new Error('không đo được');
  expect(box.width).toBeLessThanOrEqual(720);
  expect(box.width).toBeGreaterThan(480);
  expect(box.y).toBeGreaterThanOrEqual(23.5);
});
