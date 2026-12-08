import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../app/App';
import { AuthProvider } from '../auth/AuthProvider';
import type { Role } from '../api/auth';
import type { ManagedEvent } from '../api/management';

const initial: ManagedEvent = {
  event: {
    id: 7,
    title: 'Встреча клуба',
    description: 'Обсудим планы',
    location: 'Корпус А',
    organizerName: 'Студклуб',
    startsAt: '2030-12-10T15:30:00Z',
    category: { id: 1, slug: 'sport', name: 'Спорт' },
  },
  status: 'DRAFT',
  ownerId: 1,
  ownerName: 'Организатор',
  moderationNote: null,
  version: 0,
};
afterEach(() => vi.unstubAllGlobals());

function open(role: Role, status = initial.status, fails = false) {
  let entry = { ...initial, status };
  const fetchMock = vi.fn(async (path: string, options?: RequestInit) => {
    if (path === '/api/auth/me')
      return {
        ok: true,
        json: async () => ({ id: 1, username: 'user', displayName: 'Участник', role }),
      };
    if (path === '/api/auth/csrf')
      return { ok: true, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'token' }) };
    if (path === '/api/manage/events') return { ok: true, json: async () => [entry] };
    if (path === '/api/manage/events/7/status') {
      if (fails)
        return {
          ok: false,
          status: 409,
          json: async () => ({ detail: 'Событие изменилось. Обновите страницу' }),
        };
      entry = { ...entry, status: JSON.parse(options?.body as string).status, version: 1 };
      return { ok: true, json: async () => entry };
    }
    return { ok: true, status: 204, json: async () => [] };
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <MemoryRouter initialEntries={['/manage/events']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return fetchMock;
}

test('admin must confirm deletion and cancelling sends no request', async () => {
  const fetchMock = open('ADMIN');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: /^Удалить$/ }));
  await user.click(screen.getByRole('button', { name: 'Отмена' }));
  expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(false);
  await user.click(screen.getByRole('button', { name: /^Удалить$/ }));
  const confirmation = screen.getByRole('group', { name: 'Подтверждение удаления' });
  await user.click(within(confirmation).getByRole('button', { name: 'Да, удалить' }));
  expect(await screen.findByText('Мероприятие удалено')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Встреча клуба' })).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/manage/events/7?version=0',
    expect.objectContaining({ method: 'DELETE' }),
  );
});

test('student cannot open management or request its data', async () => {
  const fetchMock = open('STUDENT');
  expect(
    await screen.findByRole('heading', { name: 'Этот раздел доступен другой роли' }),
  ).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([path]) => path === '/api/manage/events')).toBe(false);
});
