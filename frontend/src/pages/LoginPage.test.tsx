import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../app/App';
import { AuthProvider } from '../auth/AuthProvider';
import type { CurrentUser } from '../api/auth';

const student: CurrentUser = {
  id: 1,
  username: 'student',
  displayName: 'Студент кампуса',
  role: 'STUDENT',
};

afterEach(() => vi.unstubAllGlobals());

function mockApi(initialUser: CurrentUser | null, acceptsLogin = true) {
  let session = initialUser;
  const fetchMock = vi.fn(async (path: string, options?: RequestInit) => {
    if (path === '/api/auth/csrf')
      return { ok: true, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'test-token' }) };
    if (path === '/api/auth/login') {
      if (!acceptsLogin) return { ok: false, status: 401 };
      expect(options?.headers).toEqual({ 'X-CSRF-TOKEN': 'test-token' });
      expect(options?.body).toBeInstanceOf(URLSearchParams);
      session = student;
      return { ok: true, status: 204 };
    }
    if (path === '/api/auth/logout') {
      session = null;
      return { ok: true, status: 204 };
    }
    if (path === '/api/auth/me' || path === '/api/organizer') {
      return session ? { ok: true, json: async () => session } : { ok: false, status: 401 };
    }
    return { ok: true, json: async () => [] };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

test('visitor is sent to login and a successful login opens the profile', async () => {
  mockApi(null);
  const user = userEvent.setup();
  open('/account');
  expect(await screen.findByRole('heading', { name: 'С возвращением' })).toBeInTheDocument();
  await user.type(screen.getByLabelText('Логин'), 'student');
  await user.type(screen.getByLabelText('Пароль', { exact: true }), 'Student123!');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  expect(await screen.findByRole('heading', { name: 'Студент кампуса' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Модерация' })).not.toBeInTheDocument();
});

test('incorrect password shows an error and keeps the login form', async () => {
  mockApi(null, false);
  const user = userEvent.setup();
  open('/login');
  await user.type(await screen.findByLabelText('Логин'), 'student');
  const password = screen.getByLabelText('Пароль', { exact: true });
  await user.type(password, 'wrong-password');
  await user.click(screen.getByRole('button', { name: 'Показать пароль' }));
  expect(password).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Неверный логин или пароль');
  expect(screen.getByRole('form', { name: 'Вход в аккаунт' })).toBeInTheDocument();
});

test('student cannot open a moderator page by entering its address', async () => {
  const fetchMock = mockApi(student);
  open('/moderation');
  expect(
    await screen.findByRole('heading', { name: 'Этот раздел доступен другой роли' }),
  ).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([path]) => path === '/api/moderation')).toBe(false);
});

test('logout removes the profile and returns to the catalog', async () => {
  mockApi(student);
  const user = userEvent.setup();
  open('/account');
  await screen.findByRole('heading', { name: 'Студент кампуса' });
  await user.click(screen.getByRole('button', { name: 'Выйти' }));
  expect(await screen.findByRole('link', { name: 'Войти' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Студент кампуса' })).not.toBeInTheDocument();
});

test('organizer sees their navigation and can open the organizer workspace', async () => {
  mockApi({
    ...student,
    username: 'organizer',
    displayName: 'Организатор кампуса',
    role: 'ORGANIZER',
  });
  open('/organizer');
  expect(await screen.findByRole('heading', { name: 'Кабинет организатора' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Организатор кампуса' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Организатору' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Модерация' })).not.toBeInTheDocument();
});
