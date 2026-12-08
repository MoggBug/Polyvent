import { render, screen } from '@testing-library/react';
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

function open(fails = false) {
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
        : { ok: true, json: async () => saved };
    if (path === '/api/manage/events') return { ok: true, json: async () => [saved] };
    return { ok: true, json: async () => saved };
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

test('a save conflict preserves the form and does not show success', async () => {
  open(true);
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Название'), ' новое');
  await user.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Событие изменилось');
  expect(screen.getByLabelText('Название')).toHaveValue('Встреча клуба новое');
  expect(screen.queryByText('Мероприятие сохранено')).not.toBeInTheDocument();
});
