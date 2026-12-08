import { useEffect, useState } from 'react';
import { ArrowUpRight, BadgeCheck, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCurrentUser, roleNames, type CurrentUser } from '../api/auth';
import { ApiError } from '../api/events';
import { useAuth } from '../auth/AuthContext';
import { LoadError } from '../components/LoadState';

export function AccountPage({
  area = 'account',
}: {
  area?: 'account' | 'organizer' | 'moderation';
}) {
  const { user, retry: refreshSession } = useAuth();
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const title =
    area === 'organizer'
      ? 'Кабинет организатора'
      : area === 'moderation'
        ? 'Кабинет модератора'
        : 'Мой профиль';

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal, area === 'account' ? '/api/auth/me' : `/api/${area}`)
      .then(setProfile)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      });
    return () => controller.abort();
  }, [area, attempt]);

  if (error === 401)
    return (
      <main className="container detail-page">
        <h1>Сеанс завершён</h1>
        <p>Войдите ещё раз, чтобы открыть свой профиль.</p>
        <button className="button button-dark" onClick={refreshSession}>
          Повторить вход
        </button>
      </main>
    );
  if (error === 403)
    return (
      <main className="container detail-page">
        <h1>Доступ ограничен</h1>
        <p>У вашей учётной записи нет доступа к этому разделу.</p>
        <Link to="/account">Мой профиль</Link>
      </main>
    );
  if (error)
    return (
      <main className="container detail-page">
        <LoadError
          retry={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}
        />
      </main>
    );
  if (!profile || !user)
    return (
      <main className="container detail-page" role="status">
        Загружаем профиль…
      </main>
    );

  return (
    <main className="container profile-page">
      <span className="eyebrow">
        <span className="status-dot" />
        ЛИЧНОЕ ПРОСТРАНСТВО
      </span>
      <h1>{title}</h1>
      <div className="profile-layout">
        <section className="profile-card" aria-label="Учётная запись">
          <span className="profile-avatar" aria-hidden="true">
            {profile.displayName.charAt(0)}
          </span>
          <div>
            <span className="role-badge">
              <BadgeCheck size={15} />
              {roleNames[profile.role]}
            </span>
            <h2>{profile.displayName}</h2>
            <p>@{profile.username}</p>
          </div>
          <dl className="profile-facts">
            <div>
              <dt>Имя</dt>
              <dd>{profile.displayName}</dd>
            </div>
            <div>
              <dt>Логин</dt>
              <dd>{profile.username}</dd>
            </div>
            <div>
              <dt>Роль</dt>
              <dd>{roleNames[profile.role]}</dd>
            </div>
          </dl>
        </section>
        <section className="profile-invitation">
          <CalendarDays size={30} strokeWidth={1.5} />
          <h2>
            Есть повод
            <br />
            остаться после пар.
          </h2>
          <p>Посмотри, что происходит в кампусе, и выбери что-нибудь по душе.</p>
          <Link className="button button-dark" to="/events">
            Открыть афишу
            <ArrowUpRight size={18} />
          </Link>
          <Link className="workspace-link" to="/my-events">
            Мои мероприятия
            <ArrowUpRight size={16} />
          </Link>
          {area === 'account' && profile.role === 'ORGANIZER' && (
            <Link className="workspace-link" to="/organizer">
              Кабинет организатора
              <ArrowUpRight size={16} />
            </Link>
          )}
          {area === 'account' && profile.role === 'MODERATOR' && (
            <Link className="workspace-link" to="/moderation">
              Кабинет модератора
              <ArrowUpRight size={16} />
            </Link>
          )}
          {area === 'account' && profile.role === 'ADMIN' && (
            <Link className="workspace-link" to="/admin">
              Управление пользователями
              <ArrowUpRight size={16} />
            </Link>
          )}
          {profile.role !== 'STUDENT' && (
            <Link className="workspace-link" to="/manage/events">
              Управление мероприятиями
              <ArrowUpRight size={16} />
            </Link>
          )}
        </section>
      </div>
    </main>
  );
}
