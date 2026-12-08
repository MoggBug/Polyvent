import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../app/App';
import { AuthProvider } from '../auth/AuthProvider';
import type { CurrentUser } from '../api/auth';

const student: CurrentUser = {
  id: 1,
  username: 'student',
  displayName: 'Студент',
  role: 'STUDENT',
};
const admin: CurrentUser = {
  id: 2,
  username: 'admin',
  displayName: 'Администратор',
  role: 'ADMIN',
};

afterEach(() => vi.unstubAllGlobals());

function open(session = admin, fails = false) {
  const fetchMock = vi.fn(async (path: string, options?: RequestInit) => {
    if (path === '/api/auth/me') return { ok: true, json: async () => session };
    if (path === '/api/admin/users') return { ok: true, json: async () => [student, admin] };
    if (path === '/api/auth/csrf')
      return { ok: true, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'token' }) };
    if (path === '/api/admin/users/1/role')
      return fails
        ? { ok: false, status: 403, json: async () => ({ detail: 'Доступ запрещён' }) }
        : { ok: true, json: async () => ({ ...student, ...JSON.parse(options?.body as string) }) };
    return { ok: true, json: async () => [] };
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return fetchMock;
}

test('admin changes a role with csrf and the administrator account has no role editor', async () => {
  const fetchMock = open();
  const user = userEvent.setup();
  const form = await screen.findByRole('form', { name: 'Роль student' });
  expect(screen.getAllByRole('combobox')).toHaveLength(1);
  expect(within(form).queryByRole('option', { name: 'Администратор' })).not.toBeInTheDocument();
  await user.selectOptions(within(form).getByRole('combobox'), 'MODERATOR');
  await user.click(within(form).getByRole('button', { name: 'Сохранить' }));
  expect(await within(form).findByRole('status')).toHaveTextContent('Роль сохранена');
  expect(within(form).getByRole('button')).toBeDisabled();
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/admin/users/1/role',
    expect.objectContaining({
      method: 'PUT',
      headers: { 'X-CSRF-TOKEN': 'token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'MODERATOR' }),
    }),
  );
});

test('student cannot open user management or request its data', async () => {
  const fetchMock = open(student);
  expect(
    await screen.findByRole('heading', { name: 'Этот раздел доступен другой роли' }),
  ).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([path]) => path === '/api/admin/users')).toBe(false);
});

test('a failed role update shows an error without claiming it was saved', async () => {
  open(admin, true);
  const user = userEvent.setup();
  const form = await screen.findByRole('form', { name: 'Роль student' });
  await user.selectOptions(within(form).getByRole('combobox'), 'ORGANIZER');
  await user.click(within(form).getByRole('button', { name: 'Сохранить' }));
  expect(await within(form).findByRole('alert')).toHaveTextContent('Доступ запрещён');
  expect(within(form).queryByRole('status')).not.toBeInTheDocument();
  expect(within(form).getByRole('button')).toBeEnabled();
});
