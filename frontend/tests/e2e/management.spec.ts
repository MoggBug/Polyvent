import { adminPassword } from './credentials';
import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Логин', { exact: true }).fill(username);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Мой профиль', exact: true })).toBeVisible();
}

async function create(page: Page, title: string) {
  await page.goto('/manage/events/new');
  await page.getByLabel('Название', { exact: true }).fill(title);
  await page
    .getByLabel('Описание', { exact: true })
    .fill('Встреча студентов кампуса. Приходите знакомиться и обсуждать идеи.');
  await page.getByLabel('Категория', { exact: true }).selectOption({ label: 'Спорт' });
  await page.getByLabel('Дата и время (Москва)').fill('2030-12-10T18:30');
  await page.getByLabel('Место проведения').fill('Корпус А, аудитория 101');
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 500;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#dce6cf';
    ctx.fillRect(0, 0, 800, 500);
    ctx.fillStyle = '#eb6c3d';
    ctx.fillRect(80, 80, 200, 340);
    ctx.fillStyle = '#24342d';
    ctx.font = 'bold 60px sans-serif';
    ctx.fillText('CAMPUS', 330, 230);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByLabel('Фотография-обложка').setInputFiles({
    name: 'campus.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  });
  await expect(page.getByAltText('Предпросмотр обложки')).toBeVisible();
  if (process.env.QA_SCREENSHOTS === 'true') {
    await page.screenshot({
      path: `test-results/editor-${test.info().project.name}.png`,
      fullPage: true,
    });
  }
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/api/manage/events') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Сохранить черновик' }).click();
  const result = await response;
  expect(result.status()).toBe(201);
  const created = await result.json();
  expect(created.event.startsAt).toBe('2030-12-10T15:30:00Z');
  await expect(page.getByText('Мероприятие сохранено', { exact: true })).toBeVisible();
  return created.event.id as number;
}

test('organizer creates a photo draft, moderator reviews it, editing requires a new approval', async ({
  page,
  context,
  browser,
}) => {
  const title = `Встреча ${test.info().project.name} ${Date.now()}`;
  const moderator = await browser.newContext({ viewport: page.viewportSize() || undefined });
  const reviewer = await moderator.newPage();
  const baseURL =
    test.info().project.use.baseURL || process.env.APP_BASE_URL || 'http://127.0.0.1:8080';
  let id: number | null = null;
  try {
    await login(page, 'organizer', process.env.APP_DEMO_ORGANIZER_PASSWORD || 'Organizer123!');
    id = await create(page, title);
    expect((await context.request.get(`/api/events/${id}`)).status()).toBe(404);
    const card = page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await card.getByRole('button', { name: 'На модерацию' }).click();
    await expect(card.getByText('На модерации', { exact: true })).toBeVisible();
    const csrf = await (await context.request.get('/api/auth/csrf')).json();
    const current = await (await context.request.get(`/api/manage/events/${id}`)).json();
    expect(
      (
        await context.request.post(`/api/manage/events/${id}/status`, {
          data: { status: 'PUBLISHED', version: current.version },
          headers: { [csrf.headerName]: csrf.token },
        })
      ).status(),
    ).toBe(403);
    await reviewer.goto(new URL('/login', baseURL).href);
    await reviewer.getByLabel('Логин', { exact: true }).fill('moderator');
    await reviewer
      .getByLabel('Пароль', { exact: true })
      .fill(process.env.APP_DEMO_MODERATOR_PASSWORD || 'Moderator123!');
    await reviewer.getByRole('button', { name: 'Войти', exact: true }).click();
    await expect(reviewer.getByRole('heading', { name: 'Мой профиль', exact: true })).toBeVisible();
    await reviewer.goto(new URL('/manage/events', baseURL).href);
    const reviewCard = reviewer
      .getByRole('listitem')
      .filter({ has: reviewer.getByRole('heading', { name: title, exact: true }) });
    await reviewCard.getByRole('button', { name: 'Отклонить', exact: true }).click();
    await reviewCard.getByLabel('Причина отклонения').fill('Добавьте подробности о программе');
    await reviewCard.getByRole('button', { name: 'Отклонить заявку' }).click();
    await expect(reviewCard.getByText('Отклонено', { exact: true })).toBeVisible();
    await page.reload();
    await expect(card.getByText(/Добавьте подробности/)).toBeVisible();
    await card.getByRole('button', { name: 'На модерацию' }).click();
    await expect(card.getByText('На модерации', { exact: true })).toBeVisible();
    await reviewer.reload();
    await reviewCard.getByRole('button', { name: 'Опубликовать', exact: true }).click();
    await expect(reviewCard.getByText('Опубликовано', { exact: true })).toBeVisible();
    await page.goto(`/events/${id}`);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByAltText(`Обложка: ${title}`)).toHaveJSProperty('naturalWidth', 800);
    if (process.env.QA_SCREENSHOTS === 'true') {
      await page.screenshot({
        path: `test-results/photo-event-${test.info().project.name}.png`,
        fullPage: true,
      });
    }
    await page.reload();
    await expect(page.getByAltText(`Обложка: ${title}`)).toBeVisible();
    await page.goto(`/manage/events/${id}/edit`);
    await expect(page.getByText(/После сохранения событие станет черновиком/)).toBeVisible();
    await page.getByLabel('Описание', { exact: true }).fill('Обновлённая программа встречи');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();
    await expect(card.getByText('Черновик', { exact: true })).toBeVisible();
    expect((await context.request.get(`/api/events/${id}`)).status()).toBe(404);
    await expect(page.locator('body')).toHaveJSProperty(
      'scrollWidth',
      await page.locator('body').evaluate((body) => body.clientWidth),
    );
    if (process.env.QA_SCREENSHOTS === 'true')
      await page.screenshot({
        path: `test-results/management-${test.info().project.name}.png`,
        fullPage: true,
      });
    await card.getByRole('button', { name: 'Удалить', exact: true }).click();
    await card.getByRole('button', { name: 'Да, удалить' }).click();
    await expect(card).toHaveCount(0);
    id = null;
  } finally {
    if (id !== null) {
      const saved = await context.request.get(`/api/manage/events/${id}`);
      if (saved.ok()) {
        const current = await saved.json();
        const token = await (await context.request.get('/api/auth/csrf')).json();
        await context.request.delete(`/api/manage/events/${id}?version=${current.version}`, {
          headers: { [token.headerName]: token.token },
        });
      }
    }
    await moderator.close();
  }
});

test('admin creates, publishes, edits and removes a photo event through the site', async ({
  page,
  context,
}) => {
  let id: number | null = null;
  const title = `Админ ${test.info().project.name} ${Date.now()}`;
  try {
    await login(page, 'admin', adminPassword());
    id = await create(page, title);
    const card = page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await card.getByRole('link', { name: 'Редактировать' }).click();
    await page.getByLabel('Место проведения').fill('Корпус Б, аудитория 202');
    await page.getByRole('button', { name: 'Убрать фото' }).click();
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();
    await expect(card.getByText(/Корпус Б/)).toBeVisible();
    await card.getByRole('button', { name: 'Опубликовать' }).click();
    await expect(card.getByText('Опубликовано', { exact: true })).toBeVisible();
    const saved = await (await context.request.get(`/api/events/${id}`)).json();
    expect(saved.photoUrl).toBe(null);
    await card.getByRole('button', { name: 'Удалить', exact: true }).click();
    await card.getByRole('button', { name: 'Да, удалить' }).click();
    await expect(card).toHaveCount(0);
    expect((await context.request.get(`/api/events/${id}`)).status()).toBe(404);
    id = null;
  } finally {
    if (id !== null) {
      const saved = await context.request.get(`/api/manage/events/${id}`);
      if (saved.ok()) {
        const current = await saved.json();
        const token = await (await context.request.get('/api/auth/csrf')).json();
        await context.request.delete(`/api/manage/events/${id}?version=${current.version}`, {
          headers: { [token.headerName]: token.token },
        });
      }
    }
  }
});
