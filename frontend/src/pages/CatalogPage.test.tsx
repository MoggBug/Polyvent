import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CampusEvent, Category } from '../api/events';
import { CatalogPage } from './CatalogPage';

const categories: Category[] = [
  { id: 1, slug: 'culture', name: 'Культура' },
  { id: 3, slug: 'sport', name: 'Спорт' },
];

function campusEvent(id: number, title: string, slug = 'sport'): CampusEvent {
  const category = categories.find((item) => item.slug === slug) ?? categories[0];
  return {
    id,
    title,
    description: 'Описание мероприятия',
    location: 'Спортивный зал',
    organizerName: 'Спортклуб',
    startsAt: '2026-12-09T15:00:00Z',
    category,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function mockApi(events: CampusEvent[] | Error) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/categories') {
      return jsonResponse(categories);
    }
    if (url.startsWith('/api/events')) {
      if (events instanceof Error) {
        throw events;
      }
      return jsonResponse(events);
    }
    throw new Error(`Неожиданный запрос ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderCatalog(initialUrl = '/events') {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <CatalogPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CatalogPage', () => {
  it('показывает мероприятия из API', async () => {
    mockApi([campusEvent(1, 'Волейбол после пар'), campusEvent(2, 'Баскетбол', 'culture')]);

    renderCatalog();

    expect(await screen.findByText('Волейбол после пар')).toBeInTheDocument();
    expect(screen.getByText('Баскетбол')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Волейбол после пар/ })).toHaveAttribute(
      'href',
      '/events/1',
    );
  });

  it('различает пустую афишу и пустой результат фильтра', async () => {
    mockApi([]);

    renderCatalog();

    expect(
      await screen.findByText('В афише пока нет предстоящих мероприятий'),
    ).toBeInTheDocument();
    expect(screen.queryByText('По выбранным фильтрам ничего не нашлось')).not.toBeInTheDocument();
  });

  it('восстанавливает фильтры из адреса и показывает пустой результат', async () => {
    mockApi([]);

    renderCatalog('/events?category=sport');

    expect(
      await screen.findByText('По выбранным фильтрам ничего не нашлось'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Спорт' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('по клику на категорию запрашивает отфильтрованную афишу', async () => {
    const fetchMock = mockApi([campusEvent(1, 'Волейбол после пар')]);
    const user = userEvent.setup();

    renderCatalog();
    await screen.findByText('Волейбол после пар');

    await user.click(screen.getByRole('button', { name: 'Спорт' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/events?category=sport'),
    );
    expect(screen.getByRole('button', { name: 'Спорт' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('передаёт выбранную дату в запрос и в адрес', async () => {
    const fetchMock = mockApi([]);

    renderCatalog();
    await screen.findByText('В афише пока нет предстоящих мероприятий');

    fireEvent.change(screen.getByLabelText('Дата'), { target: { value: '2026-12-05' } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/events?date=2026-12-05'));
  });

  it('сбрасывает оба фильтра и запрашивает полную афишу', async () => {
    const fetchMock = mockApi([]);
    const user = userEvent.setup();

    renderCatalog('/events?category=sport&date=2026-12-05');
    await screen.findByText('По выбранным фильтрам ничего не нашлось');

    await user.click(screen.getAllByRole('button', { name: 'Сбросить фильтры' })[0]);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/events'));
    expect(screen.getByRole('button', { name: 'Все' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('показывает сетевую ошибку отдельно от пустой афиши и повторяет запрос', async () => {
    const fetchMock = mockApi(new TypeError('Failed to fetch'));
    const user = userEvent.setup();

    renderCatalog();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить данные');
    expect(screen.getByText(/Не удалось связаться с сервером/)).toBeInTheDocument();
    expect(
      screen.queryByText('В афише пока нет предстоящих мероприятий'),
    ).not.toBeInTheDocument();

    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      return url === '/api/categories' ? jsonResponse(categories) : jsonResponse([
        campusEvent(1, 'Волейбол после пар'),
      ]);
    });

    await user.click(screen.getByRole('button', { name: 'Повторить' }));

    expect(await screen.findByText('Волейбол после пар')).toBeInTheDocument();
  });
});
