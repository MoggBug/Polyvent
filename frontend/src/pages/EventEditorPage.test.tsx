import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../app/App';
import { AuthProvider } from '../auth/AuthProvider';

afterEach(() => vi.unstubAllGlobals());
const category = { id: 1, slug: 'sport', name: 'Спорт' };
const saved = {
  event: {
    id: 7,
    title: 'Встреча клуба',
    description: 'Описание',
    location: 'Корпус А',
    organizerName: 'Клуб',
    startsAt: '2030-12-10T15:30:00Z',
    category,
  },
  status: 'DRAFT',
  version: 3,
  ownerId: 1,
  ownerName: 'Участник',
  moderationNote: null,
};

function open(fails = false, socialPostUrl?: string | null) {
  const entry = { ...saved, event: { ...saved.event, socialPostUrl } };
  const fetchMock = vi.fn(async (path: string, options?: RequestInit) => {
    if (path === '/api/auth/me')
      return {
        ok: true,
        json: async () => ({ id: 1, username: 'user', displayName: 'Участник', role: 'ORGANIZER' }),
      };
    if (path === '/api/auth/csrf')
      return { ok: true, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'token' }) };
    if (path === '/api/categories') return { ok: true, json: async () => [category] };
    if (options?.method === 'PUT')
      return fails
        ? {
            ok: false,
            status: 409,
            json: async () => ({ detail: 'Событие изменилось. Обновите страницу' }),
          }
        : { ok: true, json: async () => entry };
    if (path === '/api/manage/events') return { ok: true, json: async () => [entry] };
    return { ok: true, json: async () => entry };
  });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:photo');
      static revokeObjectURL = vi.fn();
    },
  );
  render(
    <MemoryRouter initialEntries={['/manage/events/7/edit']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return fetchMock;
}

test('editing uses Moscow time and submits the version and photo together', async () => {
  const fetchMock = open();
  const user = userEvent.setup();
  expect(await screen.findByLabelText('Дата и время (Москва)')).toHaveValue('2030-12-10T18:30');
  fireEvent.change(screen.getByLabelText('Дата и время (Москва)'), {
    target: { value: '2030-12-11T19:45' },
  });
  await user.upload(
    screen.getByLabelText('Фотография-обложка'),
    new File(['photo'], 'cover.png', { type: 'image/png' }),
  );
  await user.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
  expect(await screen.findByText('Мероприятие сохранено')).toBeInTheDocument();
  const request = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT')?.[1];
  expect(request?.headers).toEqual({ 'X-CSRF-TOKEN': 'token' });
  const body = request?.body as FormData;
  const payload = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(body.get('event') as Blob);
  });
  expect(JSON.parse(payload)).toMatchObject({
    version: 3,
    startsAt: '2030-12-11T16:45:00.000Z',
    categoryId: 1,
    socialPostUrl: '',
  });
  expect((body.get('photo') as File).name).toBe('cover.png');
});

test.each([
  [null, 'https://vk.com/wall-123456_789'],
  ['https://vk.com/wall-123456_789', 'https://ok.ru/group/123/topic/456'],
  ['https://vk.com/wall-123456_789', ''],
])(
  'the optional social post URL can be added, changed or cleared (%s -> %s)',
  async (before, after) => {
    const fetchMock = open(false, before);
    const user = userEvent.setup();
    const input = await screen.findByLabelText('Ссылка на пост в соцсетях (необязательно)');
    expect(input).not.toBeRequired();
    expect(input).toHaveValue(before || '');
    await user.clear(input);
    if (after) await user.type(input, after);
    await user.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
    expect(await screen.findByText('Мероприятие сохранено')).toBeInTheDocument();
    const request = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT')?.[1];
    const body = request?.body as FormData;
    const payload = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(body.get('event') as Blob);
    });
    expect(JSON.parse(payload)).toMatchObject({ socialPostUrl: after });
  },
);

test('a save conflict preserves the form and does not show success', async () => {
  open(true);
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Название'), ' новое');
  await user.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Событие изменилось');
  expect(screen.getByLabelText('Название')).toHaveValue('Встреча клуба новое');
  expect(screen.queryByText('Мероприятие сохранено')).not.toBeInTheDocument();
});
