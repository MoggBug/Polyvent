import { CalendarX, SearchX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ApiError,
  type CampusEvent,
  type Category,
  fetchCategories,
  fetchEvents,
} from '../api/events';
import { EventCard } from '../components/EventCard';
import { LoadState } from '../components/LoadState';

type CatalogSnapshot =
  | { status: 'ready'; categories: Category[]; events: CampusEvent[] }
  | { status: 'error'; error: ApiError };

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const date = searchParams.get('date') ?? '';
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `${category}|${date}|${reloadToken}`;
  const [snapshot, setSnapshot] = useState<({ key: string } & CatalogSnapshot) | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCategories(), fetchEvents({ category, date })])
      .then(([loadedCategories, loadedEvents]) => {
        if (!cancelled) {
          setSnapshot({
            key: requestKey,
            status: 'ready',
            categories: loadedCategories,
            events: loadedEvents,
          });
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setSnapshot({
            key: requestKey,
            status: 'error',
            error:
              cause instanceof ApiError ? cause : new ApiError(0, 'Неизвестная ошибка загрузки.'),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [category, date, requestKey]);

  const updateFilters = useCallback(
    (next: { category?: string; date?: string }) => {
      const params = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(next)) {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);
  const current = snapshot && snapshot.key === requestKey ? snapshot : null;
  const error = current?.status === 'error' ? current.error : null;
  const categories = current?.status === 'ready' ? current.categories : [];
  const events = current?.status === 'ready' ? current.events : null;
  const filtersActive = Boolean(category || date);
  const status = current === null ? 'loading' : current.status;

  return (
    <main className="container catalog-page">
      <div className="eyebrow">ВНЕУЧЕБНАЯ ЖИЗНЬ КАМПУСА</div>
      <h1>Афиша мероприятий</h1>
      <p>
        Встречи, лекции, игры и тренировки студенческих объединений ЯГТУ. Выберите категорию или
        дату — ссылки на фильтры можно копировать и открывать напрямую.
      </p>

      <div className="catalog-filters" role="search" aria-label="Фильтры афиши">
        <div className="catalog-filters__categories">
          <button
            type="button"
            className={`filter-chip${category === '' ? ' filter-chip--active' : ''}`}
            aria-pressed={category === ''}
            onClick={() => updateFilters({ category: '' })}
          >
            Все
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`filter-chip${category === item.slug ? ' filter-chip--active' : ''}`}
              aria-pressed={category === item.slug}
              onClick={() => updateFilters({ category: category === item.slug ? '' : item.slug })}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="catalog-filters__row">
          <label className="catalog-filters__date">
            <span>Дата</span>
            <input
              type="date"
              value={date}
              onChange={(event) => updateFilters({ date: event.target.value })}
            />
          </label>
          {filtersActive ? (
            <button
              type="button"
              className="catalog-filters__reset"
              onClick={() => setSearchParams(new URLSearchParams())}
            >
              Сбросить фильтры
            </button>
          ) : null}
        </div>
      </div>

      <LoadState status={status} error={error} onRetry={retry}>
        {events && events.length > 0 ? (
          <div className="event-grid">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="catalog-empty">
            {filtersActive ? (
              <>
                <SearchX size={30} aria-hidden="true" />
                <p className="catalog-empty__title">По выбранным фильтрам ничего не нашлось</p>
                <p className="catalog-empty__hint">
                  Попробуйте другую категорию или дату либо сбросьте фильтры.
                </p>
                <button
                  type="button"
                  className="load-state__retry"
                  onClick={() => setSearchParams(new URLSearchParams())}
                >
                  Сбросить фильтры
                </button>
              </>
            ) : (
              <>
                <CalendarX size={30} aria-hidden="true" />
                <p className="catalog-empty__title">В афише пока нет предстоящих мероприятий</p>
                <p className="catalog-empty__hint">Загляните сюда позже — афиша регулярно пополняется.</p>
              </>
            )}
          </div>
        )}
      </LoadState>
    </main>
  );
}
