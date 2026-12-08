import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, UsersRound } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/events';
import { getManagedEvent, type ManagedEvent } from '../api/management';
import { getParticipants, removeParticipant, type Participant } from '../api/registrations';
import { useAuth } from '../auth/AuthContext';

export function EventParticipantsPage() {
  const { id = '' } = useParams();
  const { retry: refreshSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [entry, setEntry] = useState<ManagedEvent | null>(null);
  const [participants, setParticipants] = useState<Participant[] | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [confirming, setConfirming] = useState<Participant | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const confirmButton = useRef<HTMLButtonElement>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const removeButton = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getManagedEvent(id, controller.signal), getParticipants(id, controller.signal)])
      .then(([event, people]) => {
        if (controller.signal.aborted) return;
        setEntry(event);
        setParticipants(people);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      });
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    if (confirming) confirmButton.current?.focus();
    else removeButton.current?.focus();
  }, [confirming]);

  function signIn() {
    refreshSession();
    navigate('/login', { state: { from: location.pathname } });
  }

  function closeConfirmation() {
    setConfirming(null);
    setActionError('');
  }

  async function remove() {
    if (!confirming) return;
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      await removeParticipant(id, confirming.userId);
      setParticipants(
        (current) => current?.filter((person) => person.userId !== confirming.userId) || [],
      );
      setMessage(`Участник ${confirming.displayName} удалён из списка.`);
      setConfirming(null);
      listHeading.current?.focus();
    } catch (failure) {
      if (failure instanceof ApiError && [401, 403, 404].includes(failure.status))
        setError(failure.status);
      else setActionError('Не удалось удалить участника. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container management-page participants-page">
      <Link className="back-link" to="/manage/events">
        <ArrowLeft size={17} />К мероприятиям
      </Link>
      <span className="eyebrow">УПРАВЛЕНИЕ ЗАПИСЯМИ</span>
      <h1>Участники мероприятия</h1>
      {error === 401 ? (
        <div className="state-panel" role="alert">
          <h2>Сеанс завершён</h2>
          <p>Войдите ещё раз, чтобы открыть список участников.</p>
          <button className="button button-dark" onClick={signIn}>
            Войти снова
          </button>
        </div>
      ) : error === 403 || error === 404 ? (
        <div className="state-panel" role="alert">
          <h2>Мероприятие недоступно</h2>
          <p>Оно удалено или у вас нет прав на просмотр его участников.</p>
          <Link className="button button-dark" to="/manage/events">
            К списку мероприятий
          </Link>
        </div>
      ) : error ? (
        <div className="state-panel" role="alert">
          <h2>Не удалось загрузить участников</h2>
          <p>Проверьте подключение и попробуйте ещё раз.</p>
          <button
            className="button button-dark"
            onClick={() => {
              setError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Попробовать снова
          </button>
        </div>
      ) : !entry || !participants ? (
        <p role="status">Загружаем участников…</p>
      ) : (
        <>
          <h2 className="participants-event-title">{entry.event.title}</h2>
          <p className="management-description">
            <time dateTime={entry.event.startsAt}>
              {new Date(entry.event.startsAt).toLocaleString('ru-RU', {
                timeZone: 'Europe/Moscow',
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </time>{' '}
            · {entry.event.location} · Московское время
          </p>
          <h2 className="participants-count" ref={listHeading} tabIndex={-1}>
            <UsersRound size={21} />
            Участников: {participants.length}
          </h2>
          {message && (
            <p className="form-success" role="status">
              {message}
            </p>
          )}
          {participants.length === 0 ? (
            <div className="state-panel">
              <h2>Пока никто не записался</h2>
              <p>Участники появятся здесь после записи на мероприятие.</p>
            </div>
          ) : (
            <ul className="participants-list">
              {participants.map((person) => (
                <li className="participant-row" key={person.userId}>
                  <div className="participant-details">
                    <h3>{person.displayName}</h3>
                    <p>@{person.username}</p>
                    <p>
                      Дата записи:{' '}
                      <time dateTime={person.registeredAt}>
                        {new Date(person.registeredAt).toLocaleString('ru-RU', {
                          timeZone: 'Europe/Moscow',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </time>
                    </p>
                  </div>
                  <button
                    className="text-button danger"
                    disabled={busy || confirming !== null}
                    aria-label={`Удалить участника ${person.displayName}`}
                    onClick={(event) => {
                      removeButton.current = event.currentTarget;
                      setConfirming(person);
                      setActionError('');
                    }}
                  >
                    Удалить участника
                  </button>
                  {confirming?.userId === person.userId && (
                    <div
                      className="delete-confirmation participant-confirmation"
                      role="dialog"
                      aria-labelledby={`remove-participant-${person.userId}`}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape' && !busy) closeConfirmation();
                      }}
                    >
                      <p id={`remove-participant-${person.userId}`}>
                        Удалить {person.displayName} из участников мероприятия?
                      </p>
                      <div className="event-buttons">
                        <button
                          ref={confirmButton}
                          className="button button-danger"
                          disabled={busy}
                          onClick={() => void remove()}
                        >
                          {busy ? 'Удаляем…' : 'Да, удалить'}
                        </button>
                        <button className="text-button" disabled={busy} onClick={closeConfirmation}>
                          Отмена
                        </button>
                      </div>
                      {actionError && (
                        <p className="form-error" role="alert">
                          {actionError}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
