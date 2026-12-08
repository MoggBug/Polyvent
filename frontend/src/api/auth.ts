import { ApiError } from './events';

export type Role = 'STUDENT' | 'ORGANIZER' | 'MODERATOR' | 'ADMIN';

export interface CurrentUser {
  id: number;
  username: string;
  displayName: string;
  role: Role;
}

export const roleNames: Record<Role, string> = {
  STUDENT: 'Студент',
  ORGANIZER: 'Организатор',
  MODERATOR: 'Модератор',
  ADMIN: 'Администратор',
};

export async function getCurrentUser(signal?: AbortSignal, path = '/api/auth/me') {
  const response = await fetch(path, {
    signal,
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<CurrentUser>;
}

export async function csrfHeaders() {
  const tokenResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!tokenResponse.ok) throw new ApiError(tokenResponse.status);
  const csrf = (await tokenResponse.json()) as { headerName: string; token: string };
  return { [csrf.headerName]: csrf.token };
}

async function authRequest(path: string, body?: URLSearchParams) {
  const headers = await csrfHeaders();
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body,
  });
  if (!response.ok) throw new ApiError(response.status);
}

export async function login(username: string, password: string) {
  await authRequest('/api/auth/login', new URLSearchParams({ username, password }));
  return getCurrentUser();
}

export function logout() {
  return authRequest('/api/auth/logout');
}

async function sendUser(path: string, method: 'POST' | 'PUT', body: unknown) {
  const headers = await csrfHeaders();
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new ApiError(response.status, problem?.detail);
  }
  return response.json() as Promise<CurrentUser>;
}

export function register(username: string, displayName: string, password: string) {
  return sendUser('/api/auth/register', 'POST', { username, displayName, password });
}

export async function getUsers(signal?: AbortSignal) {
  const response = await fetch('/api/admin/users', { signal, credentials: 'same-origin' });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<CurrentUser[]>;
}

export function changeUserRole(id: number, role: Role) {
  return sendUser(`/api/admin/users/${id}/role`, 'PUT', { role });
}
