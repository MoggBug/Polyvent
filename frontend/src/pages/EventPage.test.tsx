import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import { EventPage } from './EventPage';

afterEach(() => vi.unstubAllGlobals());

function open(socialPostUrl?: string | null) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/auth/me') return { ok: false, status: 401 };
      return {
        ok: true,
        json: async () => ({
          id: 7,
          title: 'Встреча клуба',
          description: 'Описание',
          location: 'Корпус А',
          organizerName: 'Клуб',
          startsAt: '2030-12-10T15:30:00Z',
          category: { id: 1, slug: 'sport', name: 'Спорт' },
          socialPostUrl,
        }),
      };
    }),
  );
  render(
    <MemoryRouter initialEntries={['/events/7']}>
      <AuthProvider>
        <Routes><Route path="/events/:id" element={<EventPage />} /></Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

test('a social post link opens in a new tab', async () => {
  const url = 'https://vk.com/wall-123456_789';
  open(url);
  const link = await screen.findByRole('link', { name: 'Пост о мероприятии' });
  expect(link).toHaveAttribute('href', url);
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

test.each([undefined, null, ''])(
  'an event without a social post has no empty link (%s)',
  async (url) => {
    open(url);
    expect(await screen.findByRole('heading', { name: 'Встреча клуба' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Пост о мероприятии' })).not.toBeInTheDocument();
    expect(screen.queryByText('В соцсетях')).not.toBeInTheDocument();
  },
);
