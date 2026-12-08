import { useEffect, useState } from 'react';
import { Check, UsersRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, type CampusEvent } from '../api/events';
import {
  cancelRegistration,
  getRegistration,
  joinEvent,
  type RegistrationState,
} from '../api/registrations';
import { useAuth } from '../auth/AuthContext';

export function EventRegistration({ event }: { event: CampusEvent }) {
  const { user, loading: checkingSession, error: sessionError, retry: refreshSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [registration, setRegistration] = useState<RegistrationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const past = new Date(event.startsAt).getTime() <= now;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    getRegistration(event.id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setRegistration(result);
        setError(null);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [event.id, user, attempt]);

  function signIn() {
    refreshSession();
    navigate('/login', { state: { from: location.pathname } });
  }

  function retry() {
    setError(null);
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function change() {
    if (!registration) return;
    setBusy(true);
    setError(null);
    setMessage('');
    try {
      if (registration.registered) await cancelRegistration(event.id);
      else await joinEvent(event.id);
      setRegistration({
        ...registration,
        registered: !registration.registered,
        participantCount: Math.max(
          0,
          registration.participantCount + (registration.registered ? -1 : 1),
        ),
      });
      setMessage(
        registration.registered ? 'Запись отменена.' : 'Вы записаны. Увидимся на мероприятии!',
      );
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.status : 500);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="registration-panel" aria-labelledby="registration-heading">
      <h2 id="registration-heading">Участие в мероприятии</h2>
      {checkingSession ? (
        <p role="status">Проверяем вход…</p>
      ) : sessionError ? (
        <div role="alert">
          <p>Не удалось проверить вход.</p>
          <button className="button button-light" onClick={refreshSession}>
            Повторить проверку
          </button>
        </div>
      ) : !user ? (
        <>
          <p>
            {past
              ? 'Мероприятие уже началось. Запись закрыта.'
              : 'Войдите, чтобы записаться и видеть свои мероприятия.'}
          </p>
          <Link className="button button-dark" to="/login" state={{ from: location.pathname }}>
            {past ? 'Войти в аккаунт' : 'Войти и записаться'}
          </Link>
        </>
      ) : loading ? (
        <p role="status">Проверяем вашу запись…</p>
      ) : error === 401 ? (
        <div role="alert">
          <p>Сеанс завершён. Войдите ещё раз, чтобы управлять записью.</p>
          <button className="button button-dark" onClick={signIn}>
            Войти снова
          </button>
        </div>
      ) : error === 403 || error === 404 ? (
        <div role="alert">
          <p>
            {error === 403
              ? 'Нет доступа к записи на это мероприятие.'
              : 'Мероприятие больше недоступно для записи.'}
          </p>
          <Link className="button button-light" to="/my-events">
            Мои мероприятия
          </Link>
        </div>
      ) : error ? (
        <div role="alert">
          <p>
            {error === 409
              ? 'Запись закрыта. Обновите сведения о мероприятии.'
              : 'Не удалось обновить запись. Проверьте подключение и попробуйте ещё раз.'}
          </p>
          <button className="button button-light" onClick={retry}>
            Попробовать снова
          </button>
        </div>
      ) : registration ? (
        <>
          <p className="participant-count">
            <UsersRound size={18} />
            Участников: {registration.participantCount}
          </p>
          {registration.registered && (
            <p className="registration-confirmed">
              <Check size={18} />
              Вы записаны
            </p>
          )}
          {(past || !registration.registrationOpen) && (
            <p>Запись закрыта{past ? ': мероприятие уже началось.' : '.'}</p>
          )}
          {registration.registered ? (
            <button className="button button-light" disabled={busy} onClick={() => void change()}>
              {busy ? 'Отменяем…' : 'Отменить запись'}
            </button>
          ) : (
            <button
              className="button button-dark"
              disabled={busy || past || !registration.registrationOpen}
              onClick={() => void change()}
            >
              {busy ? 'Записываем…' : 'Записаться'}
            </button>
          )}
          <Link className="registration-list-link" to="/my-events">
            Мои мероприятия
          </Link>
        </>
      ) : null}
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
