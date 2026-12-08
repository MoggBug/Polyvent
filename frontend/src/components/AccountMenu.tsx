import { useState } from 'react';
import { CalendarDays, LogOut, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AccountMenu() {
  const { user, loading, error, signOut, retry } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function exit() {
    setBusy(true);
    setMessage('');
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch {
      setMessage('Не удалось выйти. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return (
      <span className="account-loading" role="status">
        Проверяем вход…
      </span>
    );
  if (error)
    return (
      <button className="account-retry" onClick={retry}>
        Повторить проверку входа
      </button>
    );
  if (!user)
    return (
      <Link className="login-link" to="/login">
        <UserRound size={16} />
        Войти
      </Link>
    );
  return (
    <div className="account-menu">
      <Link className="account-link" to="/account" aria-label="Мой профиль">
        <UserRound size={17} />
        <span className="account-link-text">Мой профиль</span>
      </Link>
      <Link
        className="account-events-link"
        to="/my-events"
        aria-label="Мои мероприятия"
        title="Мои мероприятия"
      >
        <CalendarDays size={18} />
      </Link>
      <button
        className="logout-button"
        onClick={() => void exit()}
        disabled={busy}
        aria-label="Выйти"
      >
        <LogOut size={17} />
      </button>
      {message && (
        <span className="logout-error" role="alert">
          {message}
        </span>
      )}
    </div>
  );
}
