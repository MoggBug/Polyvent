import { expect, test } from '@playwright/test';

test('login, session restore, role restriction and logout work together', async ({
  page,
  context,
}) => {
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'С возвращением' })).toBeVisible();
  await page.getByLabel('Логин', { exact: true }).fill('student');
  await page.getByLabel('Пароль', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Неверный логин или пароль');
  const anonymousCookie = (await context.cookies()).find((item) => item.name === 'JSESSIONID');
  await page
    .getByLabel('Пароль', { exact: true })
    .fill(process.env.APP_DEMO_STUDENT_PASSWORD || 'Student123!');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Студент кампуса' })).toBeVisible();
  const cookie = (await context.cookies()).find((item) => item.name === 'JSESSIONID');
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  expect(cookie?.value).not.toBe(anonymousCookie?.value);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Студент кампуса' })).toBeVisible();
  expect((await context.request.get('/api/moderation')).status()).toBe(403);
  await page.goto('/moderation');
  await expect(
    page.getByRole('heading', { name: 'Этот раздел доступен другой роли' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.getByRole('link', { name: 'Войти', exact: true })).toBeVisible();
  expect((await context.request.get('/api/auth/me')).status()).toBe(401);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'С возвращением' })).toBeVisible();
  await expect(page.locator('body')).toHaveJSProperty(
    'scrollWidth',
    await page.locator('body').evaluate((body) => body.clientWidth),
  );
});

test('organizer and moderator get access only to their workspaces', async ({ page, context }) => {
  for (const account of [
    {
      username: 'organizer',
      password: process.env.APP_DEMO_ORGANIZER_PASSWORD || 'Organizer123!',
      path: '/organizer',
      other: '/moderation',
      title: 'Кабинет организатора',
    },
    {
      username: 'moderator',
      password: process.env.APP_DEMO_MODERATOR_PASSWORD || 'Moderator123!',
      path: '/moderation',
      other: '/organizer',
      title: 'Кабинет модератора',
    },
  ]) {
    await page.goto(account.path);
    await page.getByLabel('Логин', { exact: true }).fill(account.username);
    await page.getByLabel('Пароль', { exact: true }).fill(account.password);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await expect(page.getByRole('heading', { name: account.title })).toBeVisible();
    expect((await context.request.get(`/api${account.other}`)).status()).toBe(403);
    await page.reload();
    await expect(page.getByRole('heading', { name: account.title })).toBeVisible();
    await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.getByRole('link', { name: 'Войти', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Войти', exact: true })).toBeVisible();
  }
});
