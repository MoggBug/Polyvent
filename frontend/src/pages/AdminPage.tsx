import { useEffect, useState, type FormEvent } from 'react';
import { changeUserRole, getUsers, roleNames, type CurrentUser, type Role } from '../api/auth';
import { ApiError } from '../api/events';
import { LoadError } from '../components/LoadState';

const editableRoles: Role[] = ['STUDENT', 'ORGANIZER', 'MODERATOR'];

function UserRoleForm({
  user,
  onSaved,
}: {
  user: CurrentUser;
  onSaved: (user: CurrentUser) => void;
}) {
  const [role, setRole] = useState(user.role);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      onSaved(await changeUserRole(user.id, role));
      setMessage('Роль сохранена');
    } catch (failure) {
      setError(
        failure instanceof ApiError
          ? failure.message
          : 'Не удалось сохранить роль. Попробуйте ещё раз.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (user.role === 'ADMIN') return <span className="role-badge">{roleNames.ADMIN}</span>;

  return (
    <form
      className="role-editor"
      onSubmit={(event) => void save(event)}
      aria-label={`Роль ${user.username}`}
    >
      <label htmlFor={`role-${user.id}`}>Роль</label>
      <select
        id={`role-${user.id}`}
        value={role}
        disabled={busy}
        onChange={(event) => {
          setRole(event.target.value as Role);
          setMessage('');
        }}
      >
        {editableRoles.map((value) => (
          <option key={value} value={value}>
            {roleNames[value]}
          </option>
        ))}
      </select>
      <button className="button button-dark" type="submit" disabled={busy || role === user.role}>
        {busy ? 'Сохраняем…' : 'Сохранить'}
      </button>
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function AdminPage() {
  const [users, setUsers] = useState<CurrentUser[] | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getUsers(controller.signal)
      .then(setUsers)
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
        <p>Управление пользователями доступно только администратору.</p>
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
  if (!users)
    return (
      <main className="container detail-page" role="status">
        Загружаем пользователей…
      </main>
    );

  return (
    <main className="container profile-page">
      <span className="eyebrow">АДМИНИСТРИРОВАНИЕ</span>
      <h1>Пользователи и роли</h1>
      <p className="admin-description">
        После изменения роли пользователю достаточно обновить страницу.
      </p>
      <ul className="admin-users">
        {users.map((user) => (
          <li className="admin-user" key={user.id}>
            <div>
              <h2>{user.displayName}</h2>
              <p>@{user.username}</p>
            </div>
            <UserRoleForm
              user={user}
              onSaved={(saved) => {
                setUsers(
                  (current) =>
                    current?.map((item) => (item.id === saved.id ? saved : item)) || null,
                );
              }}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
