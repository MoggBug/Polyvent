import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/events';
import { statusNames } from '../api/management';
import { cancelRegistration, getMyRegistrations, type MyRegistration } from '../api/registrations';
import { useAuth } from '../auth/AuthContext';
import { EventPoster } from '../components/EventPoster';

export function MyEventsPage() {
  const { retry: refreshSession } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<MyRegistration[] | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getMyRegistrations(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setEntries(result);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      });
    return () => controller.abort();
  }, [attempt]);

  function signIn() {
    refreshSession();
    navigate('/login', { state: { from: '/my-events' } });
  }

  function retry() {
    setEntries(null);
    setError(null);
    setActionError('');
    setAttempt((value) => value + 1);
  }

  async function cancel(entry: MyRegistration) {
    setBusy(entry.event.id);
    setActionError('');
    setMessage('');
    try {
      await cancelRegistration(entry.event.id);
      setEntries((current) => current?.filter((item) => item.event.id !== entry.event.id) || []);
      setMessage(`Запись на «${entry.event.title}» отменена.`);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) setError(401);
      else setActionError('Не удалось отменить запись. Попробуйте ещё раз.');
    } finally {
      setBusy(null);
    }
  }

  const visible = entries?.filter((entry) => {
    const past = new Date(entry.event.startsAt).getTime() <= now;
    return filter === 'all' || (filter === 'past' ? past : !past);
  });

  return (
    <main className="container management-page registrations-page">
      <span className="eyebrow">С ТВОИМ УЧАСТИЕМ</span>
      <h1>Мои мероприятия</h1>
      <p className="management-description">
        Здесь все ваши записи, включая прошедшие события и мероприятия, снятые с публикации. Время
        указано по Москве.
      </p>
      {error === 401 ? (
        <div className="state-panel" role="alert">
          <h2>Сеанс завершён</h2>
          <p>Войдите ещё раз, чтобы увидеть свои записи.</p>
          <button className="button button-dark" onClick={signIn}>
            Войти снова
          </button>
        </div>
      ) : error ? (
        <div className="state-panel" role="alert">
          <h2>{error === 403 ? 'Доступ ограничен' : 'Не удалось загрузить ваши записи'}</h2>
          <p>
            {error === 403
              ? 'У вашей учётной записи нет доступа к этому разделу.'
              : 'Проверьте подключение и попробуйте ещё раз.'}
          </p>
          <button className="button button-dark" onClick={retry}>
            Попробовать снова
          </button>
        </div>
      ) : !entries ? (
        <p role="status">Загружаем ваши записи…</p>
      ) : (
        <>
          <div className="registration-filters" role="group" aria-label="Период мероприятий">
            {(
              [
                ['all', 'Все'],
                ['upcoming', 'Предстоящие'],
                ['past', 'Прошедшие'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className="button button-light"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {message && (
            <p className="form-success" role="status">
              {message}
            </p>
          )}
          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}
          {visible?.length === 0 ? (
            <div className="state-panel">
              <CalendarDays size={32} aria-hidden="true" />
              <h2>
                {entries.length ? 'Нет записей за этот период' : 'Вы пока никуда не записаны'}
              </h2>
              <p>
                {entries.length
                  ? 'Выберите другой период или найдите новое событие в афише.'
                  : 'Выберите событие в афише и нажмите «Записаться».'}
              </p>
              <Link className="button button-dark" to="/events">
                Открыть афишу
                <ArrowUpRight size={18} />
              </Link>
            </div>
          ) : (
            <ul className="managed-events">
              {visible?.map((entry) => {
                const past = new Date(entry.event.startsAt).getTime() <= now;
                return (
                  <li className="managed-event" key={entry.event.id}>
                    <EventPoster
                      category={entry.event.category.slug}
                      photoUrl={entry.status === 'PUBLISHED' ? entry.event.photoUrl : null}
                    />
                    <div className="managed-event-copy">
                      <div className="registration-badges">
                        <span className={`event-status status-${entry.status.toLowerCase()}`}>
                          {statusNames[entry.status]}
                        </span>
                        {past && <span className="event-status">Прошедшее</span>}
                      </div>
                      <h2>
                        {entry.status === 'PUBLISHED' ? (
                          <Link to={`/events/${entry.event.id}`}>{entry.event.title}</Link>
                        ) : (
                          entry.event.title
                        )}
                      </h2>
                      <p>
                        <time dateTime={entry.event.startsAt}>
                          {new Date(entry.event.startsAt).toLocaleString('ru-RU', {
                            timeZone: 'Europe/Moscow',
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </time>{' '}
                        · {entry.event.location}
                      </p>
                      {entry.status !== 'PUBLISHED' && (
                        <p className="moderation-note">
                          Мероприятие сейчас не опубликовано. Ваша запись сохранена; вы можете
                          отменить её здесь.
                        </p>
                      )}
                      <div className="event-buttons">
                        <button
                          className="button button-light"
                          disabled={busy !== null}
                          onClick={() => void cancel(entry)}
                        >
                          {busy === entry.event.id ? 'Отменяем…' : 'Отменить запись'}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
