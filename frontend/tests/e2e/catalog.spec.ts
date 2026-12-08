import { expect, test } from '@playwright/test';

// Проверки идут против настоящих backend и PostgreSQL с демонстрационными
// событиями; порядок запуска описан в docs/testing.md.
test.describe('публичная афиша', () => {
  test('открывает карточку мероприятия и возвращается к афише', async ({ page }) => {
    await page.goto('/events');

    await expect(page.getByRole('heading', { name: 'Афиша мероприятий' })).toBeVisible();
    const cards = page.locator('.event-card');
    await expect(cards.first()).toBeVisible();
    const title = (await cards.first().locator('.event-card__title').innerText()).trim();

    await cards.first().click();

    await expect(page.locator('.event-detail h1')).toHaveText(title);
    await expect(page.getByText('Организатор')).toBeVisible();

    await page.getByRole('button', { name: 'Назад' }).click();

    await expect(page).toHaveURL(/\/events$/);
    await expect(cards.first()).toBeVisible();
  });

  test('фильтр категории меняет адрес и оставляет события одной категории', async ({ page }) => {
    await page.goto('/events');
    await expect(page.locator('.event-card').first()).toBeVisible();

    const sportChip = page.getByRole('button', { name: 'Спорт', exact: true });
    await sportChip.click();

    await expect(page).toHaveURL(/category=sport/);
    await expect(sportChip).toHaveAttribute('aria-pressed', 'true');

    const cards = page.locator('.event-card');
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    for (let index = 0; index < count; index += 1) {
      await expect(cards.nth(index).locator('.event-poster__category')).toHaveText('Спорт');
    }
  });

  test('дата без мероприятий показывает пустое состояние, сброс возвращает афишу', async ({
    page,
  }) => {
    await page.goto('/events');
    await expect(page.locator('.event-card').first()).toBeVisible();

    await page.getByLabel('Дата').fill('2030-01-01');

    await expect(page).toHaveURL(/date=2030-01-01/);
    await expect(page.getByText('По выбранным фильтрам ничего не нашлось')).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).first().click();

    await expect(page).not.toHaveURL(/date=/);
    await expect(page.locator('.event-card').first()).toBeVisible();
  });

  test('F5 на карточке сохраняет мероприятие', async ({ page }) => {
    await page.goto('/events');
    await page.locator('.event-card').first().click();
    await expect(page.locator('.event-detail h1')).toBeVisible();
    const title = (await page.locator('.event-detail h1').innerText()).trim();

    await page.reload();

    await expect(page.locator('.event-detail h1')).toHaveText(title);
  });

  test('неизвестный ID показывает отсутствие мероприятия', async ({ page }) => {
    await page.goto('/events/999999');

    await expect(page.getByText('Мероприятие не найдено')).toBeVisible();
  });
});
