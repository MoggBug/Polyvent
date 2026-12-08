import { csrfHeaders } from './auth';
import { ApiError, type CampusEvent } from './events';

export type EventStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'REJECTED';
export const statusNames: Record<EventStatus, string> = {
  DRAFT: 'Черновик',
  PENDING: 'На модерации',
  PUBLISHED: 'Опубликовано',
  REJECTED: 'Отклонено',
};
export interface ManagedEvent {
  event: CampusEvent;
  status: EventStatus;
  ownerId: number | null;
  ownerName: string | null;
  moderationNote: string | null;
  version: number;
}
export interface EventInput {
  title: string;
  description: string;
  location: string;
  organizerName: string;
  socialPostUrl?: string | null;
  startsAt: string;
  categoryId: number;
  version?: number;
  removePhoto: boolean;
}

async function response(path: string, options?: RequestInit) {
  const result = await fetch(path, { credentials: 'same-origin', ...options });
  if (!result.ok) {
    const problem = (await result.json().catch(() => null)) as { detail?: string } | null;
    throw new ApiError(result.status, problem?.detail);
  }
  return result;
}

export async function getManagedEvents(signal: AbortSignal) {
  return (await response('/api/manage/events', { signal })).json() as Promise<ManagedEvent[]>;
}

export async function getManagedEvent(id: string, signal: AbortSignal) {
  return (
    await response(`/api/manage/events/${encodeURIComponent(id)}`, { signal })
  ).json() as Promise<ManagedEvent>;
}

export async function saveEvent(id: number | null, event: EventInput, photo: File | null) {
  const body = new FormData();
  body.set('event', new Blob([JSON.stringify(event)], { type: 'application/json' }));
  if (photo) body.set('photo', photo);
  const result = await response(`/api/manage/events${id === null ? '' : `/${id}`}`, {
    method: id === null ? 'POST' : 'PUT',
    headers: await csrfHeaders(),
    body,
  });
  return result.json() as Promise<ManagedEvent>;
}

export async function deleteEvent(id: number, version: number) {
  await response(`/api/manage/events/${id}?version=${version}`, {
    method: 'DELETE',
    headers: await csrfHeaders(),
  });
}

export async function changeEventStatus(entry: ManagedEvent, status: EventStatus, note = '') {
  const result = await response(`/api/manage/events/${entry.event.id}/status`, {
    method: 'POST',
    headers: { ...(await csrfHeaders()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, note, version: entry.version }),
  });
  return result.json() as Promise<ManagedEvent>;
}
