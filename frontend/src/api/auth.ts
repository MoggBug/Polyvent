import { ApiError } from './events';

export type Role = 'STUDENT' | 'ORGANIZER' | 'MODERATOR';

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

async function authRequest(path: string, body?: URLSearchParams) {
  const tokenResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!tokenResponse.ok) throw new ApiError(tokenResponse.status);
  const csrf = (await tokenResponse.json()) as { headerName: string; token: string };
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { [csrf.headerName]: csrf.token },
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
