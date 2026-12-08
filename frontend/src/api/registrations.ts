import { csrfHeaders } from './auth';
import { ApiError, type CampusEvent } from './events';
import type { EventStatus } from './management';

export interface RegistrationState {
  registered: boolean;
  participantCount: number;
  registrationOpen: boolean;
}

export interface MyRegistration {
  event: CampusEvent;
  status: EventStatus;
  registeredAt: string;
}

export interface Participant {
  userId: number;
  username: string;
  displayName: string;
  registeredAt: string;
}

async function request(path: string, options?: RequestInit) {
  const response = await fetch(path, { credentials: 'same-origin', ...options });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new ApiError(response.status, problem?.detail);
  }
  return response;
}

export async function getRegistration(id: number, signal: AbortSignal) {
  return (
    await request(`/api/events/${id}/registration`, { signal })
  ).json() as Promise<RegistrationState>;
}

export async function joinEvent(id: number) {
  await request(`/api/events/${id}/registration`, {
    method: 'POST',
    headers: await csrfHeaders(),
  });
}

export async function cancelRegistration(id: number) {
  await request(`/api/events/${id}/registration`, {
    method: 'DELETE',
    headers: await csrfHeaders(),
  });
}

export async function getMyRegistrations(signal: AbortSignal) {
  return (await request('/api/registrations/mine', { signal })).json() as Promise<MyRegistration[]>;
}

export async function getParticipants(id: string, signal: AbortSignal) {
  return (
    await request(`/api/manage/events/${encodeURIComponent(id)}/participants`, { signal })
  ).json() as Promise<Participant[]>;
}

export async function removeParticipant(id: string, userId: number) {
  await request(`/api/manage/events/${encodeURIComponent(id)}/participants/${userId}`, {
    method: 'DELETE',
    headers: await csrfHeaders(),
  });
}
