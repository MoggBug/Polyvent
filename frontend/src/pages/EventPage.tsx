import { ArrowLeft, CalendarDays, MapPin, SearchX, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ApiError,
  type CampusEvent,
  fetchEvent,
  formatCampusDate,
  formatCampusDateTime,
} from '../api/events';
import { EventPoster } from '../components/EventPoster';
import { LoadState } from '../components/LoadState';

type EventSnapshot =
  | { status: 'ready'; event: CampusEvent }
  | { status: 'error'; error: ApiError };

import { EventRegistration } from '../components/EventRegistration';

export function EventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `${id}|${reloadToken}`;
  const [snapshot, setSnapshot] = useState<({ key: string } & EventSnapshot) | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchEvent(id)
      .then((loaded) => {
        if (!cancelled) setSnapshot({ key: requestKey, status: 'ready', event: loaded });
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
  }, [id, requestKey]);

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);
  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/events');
    }
  }, [navigate]);

  const current = snapshot && snapshot.key === requestKey ? snapshot : null;
  const error = current?.status === 'error' ? current.error : null;
  const event = current?.status === 'ready' ? current.event : null;
  const notFound = error?.status === 404;
  const status = current === null ? 'loading' : notFound ? 'ready' : current.status;

  return (
    <main className="container detail-page">
      <button type="button" className="back-link" onClick={goBack}>
        <ArrowLeft size={16} aria-hidden="true" />
        Назад
      </button>

      {notFound ? (
        <div className="catalog-empty">
          <SearchX size={30} aria-hidden="true" />
          <p className="catalog-empty__title">Мероприятие не найдено</p>
          <p className="catalog-empty__hint">
            Возможно, событие снято с публикации или ссылка устарела.
          </p>
          <Link className="load-state__retry" to="/events">
            Вернуться к афише
          </Link>
        </div>
      ) : (
        <LoadState status={status} error={error} onRetry={retry}>
          {event ? (
            <article className="event-detail">
              <EventPoster category={event.category} photoUrl={event.photoUrl} alt={`Обложка: ${event.title}`} />
              <div className="event-detail__body">
                <div className="eyebrow">{event.category.name.toUpperCase()}</div>
                <h1>{event.title}</h1>
                <dl className="event-detail__facts">
                  <div>
                    <dt>
                      <CalendarDays size={16} aria-hidden="true" />
                      Когда
                    </dt>
                    <dd>
                      <time dateTime={event.startsAt}>{formatCampusDateTime(event.startsAt)}</time>
                      <span className="event-detail__sub">{formatCampusDate(event.startsAt)}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <MapPin size={16} aria-hidden="true" />
                      Где
                    </dt>
                    <dd>{event.location}</dd>
                  </div>
                  <div>
                    <dt>
                      <UserRound size={16} aria-hidden="true" />
                      Организатор
                    </dt>
                    <dd>{event.organizerName}</dd>
                  </div>
                </dl>
                <p className="event-detail__description">{event.description}</p>
{event.socialPostUrl && <p><a href={event.socialPostUrl} target="_blank" rel="noopener noreferrer">Пост о мероприятии</a></p>}
<EventRegistration event={event} />
              </div>
            </article>
          ) : null}
        </LoadState>
      )}
    </main>
  );
}
