import {
  expect,
  test as base,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test';

interface SessionUser {
  id: number;
  username: string;
  displayName: string;
}

interface ParticipationFixture {
  id: number;
  title: string;
  organizer: BrowserContext;
  moderator: BrowserContext;
}

async function csrf(request: APIRequestContext) {
  const response = await request.get('/api/auth/csrf');
  expect(response.ok()).toBe(true);
  const token = (await response.json()) as { headerName: string; token: string };
  return { [token.headerName]: token.token };
}

async function login(request: APIRequestContext, username: string, password: string) {
  const response = await request.post('/api/auth/login', {
    headers: await csrf(request),
    form: { username, password },
  });
  expect(response.status()).toBe(204);
  const session = await request.get('/api/auth/me');
  expect(session.ok()).toBe(true);
  return (await session.json()) as SessionUser;
}

async function changeStatus(request: APIRequestContext, id: number, status: string) {
  const saved = await request.get(`/api/manage/events/${id}`);
  expect(saved.ok()).toBe(true);
  const current = await saved.json();
  const response = await request.post(`/api/manage/events/${id}/status`, {
    headers: await csrf(request),
    data: { status, version: current.version, note: '' },
  });
  expect(response.ok()).toBe(true);
}

async function checkLayout(page: Page, screenshot: string) {
  await expect(page.locator('body')).toHaveJSProperty(
    'scrollWidth',
    await page.locator('body').evaluate((body) => body.clientWidth),
  );
  if (process.env.QA_SCREENSHOTS === 'true') {
    await page.screenshot({
      path: `test-results/participation-${screenshot}-${base.info().project.name}.png`,
      fullPage: true,
    });
  }
}

const test = base.extend<{ participation: ParticipationFixture }>({
  participation: async ({ browser, baseURL, page }, runTest, info) => {
    const origin = baseURL || process.env.APP_BASE_URL || 'http://127.0.0.1:8080';
    const organizer = await browser.newContext({ baseURL: origin });
    const moderator = await browser.newContext({ baseURL: origin });
    let id: number | null = null;
    const title = `Участие ${info.project.name} ${Date.now()}-${info.parallelIndex}`;
    try {
      const owner = await login(
        organizer.request,
        'organizer',
        process.env.APP_DEMO_ORGANIZER_PASSWORD || 'Organizer123!',
      );
      await login(
        moderator.request,
        'moderator',
        process.env.APP_DEMO_MODERATOR_PASSWORD || 'Moderator123!',
      );
      const categoriesResponse = await organizer.request.get('/api/categories');
      expect(categoriesResponse.ok()).toBe(true);
      const categories = (await categoriesResponse.json()) as { id: number }[];
      expect(categories.length).toBeGreaterThan(0);
      const image = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 80;
        canvas.height = 50;
        const drawing = canvas.getContext('2d')!;
        drawing.fillStyle = '#dce6cf';
        drawing.fillRect(0, 0, 80, 50);
        return canvas.toDataURL('image/png').split(',')[1];
      });
      const created = await organizer.request.post('/api/manage/events', {
        headers: await csrf(organizer.request),
        multipart: {
          photo: { name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') },
          event: {
            name: 'event.json',
            mimeType: 'application/json',
            buffer: Buffer.from(
              JSON.stringify({
                title,
                description: 'Встреча участников кампуса с обсуждением студенческих проектов.',
                location: 'Корпус А, аудитория 101',
                organizerName: owner.displayName,
                startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
                categoryId: categories[0].id,
                removePhoto: false,
              }),
            ),
          },
        },
      });
      expect(created.status()).toBe(201);
      const entry = await created.json();
      id = entry.event.id as number;
      await changeStatus(organizer.request, id, 'PENDING');
      await changeStatus(moderator.request, id, 'PUBLISHED');
      await runTest({ id, title, organizer, moderator });
    } finally {
      try {
        if (id !== null) {
          const saved = await organizer.request.get(`/api/manage/events/${id}`);
          if (saved.status() !== 404) {
            expect(saved.ok()).toBe(true);
            const current = await saved.json();
            const deleted = await organizer.request.delete(
              `/api/manage/events/${id}?version=${current.version}`,
              { headers: await csrf(organizer.request) },
            );
            expect(deleted.status()).toBe(204);
          }
        }
      } finally {
        await Promise.all([organizer.close(), moderator.close()]);
      }
    }
  },
});

test.setTimeout(60_000);

test('a participant returns from login, manages their registration and can be removed by the organizer', async ({
  page,
  context,
  participation,
}) => {
  const { id, title, organizer, moderator } = participation;
  const main = page.getByRole('main');
  await page.goto(`/events/${id}`);
  await expect(main.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await main.getByRole('link', { name: 'Войти и записаться', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'С возвращением' })).toBeVisible();
  await main.getByLabel('Логин', { exact: true }).fill('student');
  await main
    .getByLabel('Пароль', { exact: true })
    .fill(process.env.APP_DEMO_STUDENT_PASSWORD || 'Student123!');
  await main.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/events/${id}$`));
  await main.getByRole('button', { name: 'Записаться', exact: true }).click();
  await expect(main.getByText('Вы записаны', { exact: true })).toBeVisible();
  await expect(main.getByText('Участников: 1', { exact: true })).toBeVisible();
  await checkLayout(page, 'registration');

  await main.getByRole('link', { name: 'Мои мероприятия', exact: true }).click();
  const card = main
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
  await expect(card).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 80);
  await checkLayout(page, 'my-events');
  await card.getByRole('button', { name: 'Отменить запись', exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(main.getByRole('status')).toContainText('Запись на');

  await page.goto(`/events/${id}`);
  await main.getByRole('button', { name: 'Записаться', exact: true }).click();
  await expect(main.getByText('Вы записаны', { exact: true })).toBeVisible();
  const student = (await (await context.request.get('/api/auth/me')).json()) as SessionUser;
  const organizerPage = await organizer.newPage();
  await organizerPage.setViewportSize(page.viewportSize() || { width: 1280, height: 720 });
  const organizerMain = organizerPage.getByRole('main');
  await organizerPage.goto('/manage/events');
  const managedCard = organizerMain
    .getByRole('listitem')
    .filter({ has: organizerPage.getByRole('heading', { name: title, exact: true }) });
  await managedCard.getByRole('link', { name: 'Участники', exact: true }).click();
  await expect(organizerMain.getByRole('heading', { name: title, exact: true })).toBeVisible();
  const participant = organizerMain
    .getByRole('listitem')
    .filter({
      has: organizerPage.getByRole('heading', { name: student.displayName, exact: true }),
    });
  await expect(participant.getByText(`@${student.username}`, { exact: true })).toBeVisible();
  await expect(participant.getByText(/Дата записи:/)).toBeVisible();
  await expect(organizerMain.getByText('Участников: 1', { exact: true })).toBeVisible();
  await checkLayout(organizerPage, 'participants');
  const remove = participant.getByRole('button', {
    name: `Удалить участника ${student.displayName}`,
    exact: true,
  });
  await remove.click();
  const dialog = participant.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Да, удалить', exact: true })).toBeFocused();
  await dialog.getByRole('button', { name: 'Отмена', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(remove).toBeFocused();
  await expect(participant).toBeVisible();
  await remove.click();
  await dialog.getByRole('button', { name: 'Да, удалить', exact: true }).click();
  await expect(participant).toHaveCount(0);
  await expect(organizerMain.getByText('Участников: 0', { exact: true })).toBeVisible();
  await page.goto('/my-events');
  await expect(main.getByRole('heading', { name: 'Мои мероприятия', exact: true })).toBeVisible();
  await expect(main.getByRole('group', { name: 'Период мероприятий' })).toBeVisible();
  await expect(card).toHaveCount(0);

  await page.goto(`/events/${id}`);
  await main.getByRole('button', { name: 'Записаться', exact: true }).click();
  await expect(main.getByText('Вы записаны', { exact: true })).toBeVisible();
  await changeStatus(moderator.request, id, 'DRAFT');
  expect((await context.request.get(`/api/events/${id}`)).status()).toBe(404);
  await page.goto('/my-events');
  await expect(card).toBeVisible();
  await expect(card.getByText(/Мероприятие сейчас не опубликовано/)).toBeVisible();
  await expect(card.locator('img')).toHaveCount(0);
  await expect(card.getByRole('link', { name: title, exact: true })).toHaveCount(0);
  await card.getByRole('button', { name: 'Отменить запись', exact: true }).click();
  await expect(card).toHaveCount(0);
  const roster = await organizer.request.get(`/api/manage/events/${id}/participants`);
  expect(roster.ok()).toBe(true);
  expect(await roster.json()).toEqual([]);
});

test('concurrent joins create one registration and students cannot read the participant roster', async ({
  page,
  context,
  participation,
}) => {
  const { id, title, organizer } = participation;
  const student = await login(
    context.request,
    'student',
    process.env.APP_DEMO_STUDENT_PASSWORD || 'Student123!',
  );
  const initial = await context.request.get(`/api/events/${id}/registration`);
  expect(initial.ok()).toBe(true);
  expect(await initial.json()).toMatchObject({ registered: false, participantCount: 0 });
  const headers = await csrf(context.request);
  const responses = await Promise.all([
    context.request.post(`/api/events/${id}/registration`, { headers }),
    context.request.post(`/api/events/${id}/registration`, { headers }),
  ]);
  expect(responses.map((response) => response.status())).toEqual([204, 204]);
  const registered = await context.request.get(`/api/events/${id}/registration`);
  expect(registered.ok()).toBe(true);
  expect(await registered.json()).toMatchObject({ registered: true, participantCount: 1 });
  const mine = await context.request.get('/api/registrations/mine');
  expect(mine.ok()).toBe(true);
  const ownEntries = (await mine.json()) as { event: { id: number } }[];
  expect(ownEntries.filter((entry) => entry.event.id === id)).toHaveLength(1);
  const roster = await organizer.request.get(`/api/manage/events/${id}/participants`);
  expect(roster.ok()).toBe(true);
  const participants = await roster.json();
  expect(participants).toHaveLength(1);
  expect(participants).toMatchObject([{ userId: student.id, username: student.username }]);
  expect((await context.request.get(`/api/manage/events/${id}/participants`)).status()).toBe(403);

  await page.goto(`/events/${id}`);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(main.getByText('Вы записаны', { exact: true })).toBeVisible();
  await expect(main.getByText('Участников: 1', { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Отменить запись', exact: true })).toBeEnabled();
  await checkLayout(page, 'concurrent-join');
});
