import { adminPassword } from './credentials';
import { expect, test } from '@playwright/test';

test('registration and administrator role changes work with the real API', async ({
  page,
  context,
  browser,
}) => {
  const username = `user_${Date.now()}_${test.info().project.name}`;
  await page.goto('/register');
  await page.getByLabel('Ваше имя').fill('Новый участник');
  await page.getByLabel('Логин', { exact: true }).fill(username);
  await page.getByLabel('Пароль', { exact: true }).fill('Campus123!');
  await page.getByLabel('Повторите пароль').fill('Campus123!');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByRole('status')).toContainText('Аккаунт создан');
  await page.getByLabel('Пароль', { exact: true }).fill('Campus123!');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Новый участник' })).toBeVisible();
  expect((await context.request.get('/api/admin/users')).status()).toBe(403);
  const session = await (await context.request.get('/api/auth/me')).json();
  expect(session.role).toBe('STUDENT');

  const adminContext = await browser.newContext({ viewport: page.viewportSize() || undefined });
  try {
    const adminPage = await adminContext.newPage();
    await adminPage.goto(new URL('/admin', page.url()).href);
    await adminPage.getByLabel('Логин', { exact: true }).fill('admin');
    await adminPage
      .getByLabel('Пароль', { exact: true })
      .fill(adminPassword());
    await adminPage.getByRole('button', { name: 'Войти', exact: true }).click();
    const form = adminPage.getByRole('form', { name: `Роль ${username}`, exact: true });
    await expect(form).toBeVisible();
    for (const role of ['ORGANIZER', 'MODERATOR', 'STUDENT']) {
      await form.getByRole('combobox').selectOption(role);
      await form.getByRole('button', { name: 'Сохранить' }).click();
      await expect(form.getByRole('status')).toHaveText('Роль сохранена');
      expect((await context.request.get('/api/organizer')).status()).toBe(
        role === 'ORGANIZER' ? 200 : 403,
      );
      expect((await context.request.get('/api/moderation')).status()).toBe(
        role === 'MODERATOR' ? 200 : 403,
      );
    }
    await expect(adminPage.locator('body')).toHaveJSProperty(
      'scrollWidth',
      await adminPage.locator('body').evaluate((body) => body.clientWidth),
    );
    if (process.env.QA_SCREENSHOTS === 'true')
      await adminPage.screenshot({
        path: `test-results/admin-${test.info().project.name}.png`,
        fullPage: true,
      });
    await adminPage.reload();
    await expect(form.getByRole('combobox')).toHaveValue('STUDENT');
  } finally {
    await adminContext.close();
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Новый участник' })).toBeVisible();
  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.getByRole('link', { name: 'Войти', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/(?:login)?$/);
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Создать аккаунт' })).toBeVisible();
  await expect(page.locator('body')).toHaveJSProperty(
    'scrollWidth',
    await page.locator('body').evaluate((body) => body.clientWidth),
  );
  if (process.env.QA_SCREENSHOTS === 'true')
    await page.screenshot({
      path: `test-results/register-${test.info().project.name}.png`,
      fullPage: true,
    });
});
