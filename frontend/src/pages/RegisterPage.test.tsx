import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../app/App';
import { AuthProvider } from '../auth/AuthProvider';

afterEach(() => vi.unstubAllGlobals());

function open(duplicate = false) {
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/auth/me') return { ok: false, status: 401 };
    if (path === '/api/auth/csrf')
      return { ok: true, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'token' }) };
    if (path === '/api/auth/register')
      return duplicate
        ? { ok: false, status: 409, json: async () => ({ detail: 'Этот логин уже занят' }) }
        : { ok: true, json: async () => ({ username: 'new_student', role: 'STUDENT' }) };
    return { ok: true, json: async () => [] };
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return fetchMock;
}

async function fill(confirmation = 'Campus123!') {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Ваше имя'), 'Новый студент');
  await user.type(screen.getByLabelText('Логин'), 'New_Student');
  await user.type(screen.getByLabelText('Пароль', { exact: true }), 'Campus123!');
  await user.type(screen.getByLabelText('Повторите пароль'), confirmation);
  await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
}

test('registration sends csrf and no role, then opens login without retaining the password', async () => {
  const fetchMock = open();
  await fill();
  expect(await screen.findByRole('status')).toHaveTextContent('Аккаунт создан');
  expect(screen.getByLabelText('Логин')).toHaveValue('new_student');
  expect(screen.getByLabelText('Пароль', { exact: true })).toHaveValue('');
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/auth/register',
    expect.objectContaining({
      method: 'POST',
      headers: { 'X-CSRF-TOKEN': 'token', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'New_Student',
        displayName: 'Новый студент',
        password: 'Campus123!',
      }),
    }),
  );
});

test('different passwords do not send a registration request', async () => {
  const fetchMock = open();
  await fill('Other123!');
  expect(await screen.findByRole('alert')).toHaveTextContent('Пароли не совпадают');
  expect(fetchMock.mock.calls.some(([path]) => path === '/api/auth/register')).toBe(false);
});

test('a taken username keeps the form and shows the server message', async () => {
  open(true);
  await fill();
  expect(await screen.findByRole('alert')).toHaveTextContent('Этот логин уже занят');
  expect(screen.getByRole('form', { name: 'Регистрация' })).toBeInTheDocument();
});
