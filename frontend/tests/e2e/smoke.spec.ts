import { expect, test } from '@playwright/test';

test('главная страница и переход в раздел «О сервисе»', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/PolEvent/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Вне пар.');

  await page.getByRole('link', { name: 'О сервисе' }).first().click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('больше, чем пары');
});

test('неизвестный адрес показывает страницу 404', async ({ page }) => {
  await page.goto('/');

  await page.evaluate(() => {
    window.history.pushState({}, '', '/no-such-page');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible();
});
