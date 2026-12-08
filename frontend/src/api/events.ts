export interface Category {
  id: number;
  slug: string;
  name: string;
}

export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  organizerName: string;
  startsAt: string;
  category: Category;
  photoUrl?: string | null;
  socialPostUrl?: string | null;
}

export interface EventsQuery {
  category?: string;
  date?: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message = status === 404 ? 'Мероприятие не найдено' : 'Не удалось загрузить данные') {
    super(message);
    this.status = status;
  }
}

async function describeError(response: Response): Promise<string> {
  try {
    const problem = (await response.json()) as { detail?: unknown };
    if (typeof problem.detail === 'string' && problem.detail) {
      return problem.detail;
    }
  } catch {
    // тело ответа не JSON — используем запасной текст ниже
  }
  return `Сервер ответил ошибкой ${response.status}. Повторите попытку позже.`;
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = signal ? await fetch(url, { signal }) : await fetch(url);
  } catch {
    throw new ApiError(0, 'Не удалось связаться с сервером. Проверьте подключение.');
  }
  if (!response.ok) {
    throw new ApiError(response.status, await describeError(response));
  }
  return (await response.json()) as T;
}

export function fetchCategories(): Promise<Category[]> {
  return getJson<Category[]>('/api/categories');
}

export function fetchEvents(query: EventsQuery = {}): Promise<CampusEvent[]> {
  const params = new URLSearchParams();
  if (query.category) params.set('category', query.category);
  if (query.date) params.set('date', query.date);
  const suffix = params.toString();
  return getJson<CampusEvent[]>(suffix ? `/api/events?${suffix}` : '/api/events');
}

export function fetchEvent(id: string | number): Promise<CampusEvent> {
  return getJson<CampusEvent>(`/api/events/${id}`);
}

const CAMPUS_ZONE = 'Europe/Moscow';

export function formatCampusDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: CAMPUS_ZONE,
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatCampusDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: CAMPUS_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(iso));
}

export function getCategories(signal: AbortSignal) { return getJson<Category[]>("/api/categories", signal); }
export function getEvent(id: string, signal: AbortSignal) { return getJson<CampusEvent>(`/api/events/${encodeURIComponent(id)}`, signal); }
