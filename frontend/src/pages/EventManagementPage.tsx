import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { getManagedEvents, statusNames, type ManagedEvent } from '../api/management';
import { ApiError } from '../api/events';
import { useAuth } from '../auth/AuthContext';
import { EventPoster } from '../components/EventPoster';
import { EventActions } from '../components/EventActions';
import { LoadError } from '../components/LoadState';

export function EventManagementPage() {
  const { user } = useAuth();
  const location = useLocation();
  const manager = user?.role === 'ADMIN' || user?.role === 'MODERATOR';
  const [entries, setEntries] = useState<ManagedEvent[] | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('');
  const [message, setMessage] = useState(
    (location.state as { message?: string } | null)?.message || '',
  );

  useEffect(() => {
    const controller = new AbortController();
    getManagedEvents(controller.signal)
      .then(setEntries)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      });
    return () => controller.abort();
  }, [attempt]);

  if (error === 401 || error === 403)
    return (
      <main className="container detail-page">
        <h1>Доступ ограничен</h1>
        <p>У вашей учётной записи нет прав на управление мероприятиями.</p>
      </main>
    );
  if (error)
    return (
      <main className="container detail-page">
        <LoadError
          retry={() => {
            setError(null);
            setAttempt(attempt + 1);
          }}
        />
      </main>
    );
  if (!entries)
    return (
      <main className="container detail-page" role="status">
        Загружаем мероприятия…
      </main>
    );
  const visible = entries.filter((entry) => !filter || entry.status === filter);

  return (
    <main className="container management-page">
      <div className="management-heading">
        <div>
          <span className="eyebrow">{manager ? 'УПРАВЛЕНИЕ АФИШЕЙ' : 'КАБИНЕТ ОРГАНИЗАТОРА'}</span>
          <h1>{manager ? 'Мероприятия' : 'Мои события'}</h1>
        </div>
        <Link className="button button-dark" to="/manage/events/new">
          <Plus size={18} />
          Создать мероприятие
        </Link>
      </div>
      <p className="management-description">
        {manager
          ? 'Создавайте события и проверяйте заявки организаторов.'
          : 'Создавайте свои события и отправляйте их на модерацию. После одобрения они появятся в афише.'}
      </p>
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
      <label className="management-filter">
        Статус
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Все статусы</option>
          {Object.entries(statusNames).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {visible.length === 0 ? (
        <div className="state-panel">
          <h2>Пока нет мероприятий</h2>
          <p>Создайте новое событие или выберите другой статус.</p>
        </div>
      ) : (
        <ul className="managed-events">
          {visible.map((entry) => (
            <li className="managed-event" key={entry.event.id}>
              <EventPoster category={entry.event.category.slug} photoUrl={entry.event.photoUrl} />
              <div className="managed-event-copy">
                <span className={`event-status status-${entry.status.toLowerCase()}`}>
                  {statusNames[entry.status]}
                </span>
                <h2>
                  {entry.status === 'PUBLISHED' ? (
                    <Link to={`/events/${entry.event.id}`}>{entry.event.title}</Link>
                  ) : (
                    entry.event.title
                  )}
                </h2>
                <p>
                  {new Date(entry.event.startsAt).toLocaleString('ru-RU', {
                    timeZone: 'Europe/Moscow',
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}{' '}
                  · {entry.event.location}
                </p>
                {manager && (
                  <p className="event-author">Автор: {entry.ownerName || 'Событие кампуса'}</p>
                )}
                {entry.moderationNote && (
                  <p className="moderation-note">Причина отклонения: {entry.moderationNote}</p>
                )}
                <EventActions
                  entry={entry}
                  manager={manager}
                  onSaved={(saved) =>
                    setEntries(
                      (current) =>
                        current?.map((item) => (item.event.id === saved.event.id ? saved : item)) ||
                        null,
                    )
                  }
                  onDeleted={() => {
                    setEntries(
                      (current) =>
                        current?.filter((item) => item.event.id !== entry.event.id) || null,
                    );
                    setMessage('Мероприятие удалено');
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
