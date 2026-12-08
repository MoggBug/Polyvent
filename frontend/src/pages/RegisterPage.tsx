import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, UserPlus } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { ApiError } from '../api/events';
import { useAuth } from '../auth/AuthContext';

export function RegisterPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    if (password !== confirmation) {
      setMessage('Пароли не совпадают');
      return;
    }
    setBusy(true);
    try {
      const created = await register(username, displayName, password);
      setPassword('');
      setConfirmation('');
      navigate('/login', {
        replace: true,
        state: { registered: true, username: created.username },
      });
    } catch (failure) {
      setMessage(
        failure instanceof ApiError
          ? failure.message
          : 'Не удалось создать аккаунт. Проверьте подключение и попробуйте ещё раз.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!loading && user) return <Navigate to="/account" replace />;

  return (
    <main className="container auth-page">
      <Link className="back-link" to="/">
        <ArrowLeft size={17} />К афише
      </Link>
      <section className="login-panel register-panel" aria-labelledby="register-heading">
        <span className="login-icon">
          <UserPlus size={25} />
        </span>
        <span className="eyebrow">ПРИСОЕДИНЯЙСЯ К КАМПУСУ</span>
        <h1 id="register-heading">Создать аккаунт</h1>
        <p className="login-description">Укажи имя и придумай данные для входа.</p>
        <form onSubmit={(event) => void submit(event)} aria-label="Регистрация">
          <label htmlFor="display-name">Ваше имя</label>
          <input
            id="display-name"
            name="displayName"
            autoComplete="name"
            required
            maxLength={100}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            disabled={busy}
          />
          <label htmlFor="register-username">Логин</label>
          <input
            id="register-username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9_]{3,32}"
            aria-describedby="username-hint"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={busy}
          />
          <p id="username-hint" className="field-hint">
            3–32 латинские буквы, цифры или знак подчёркивания.
          </p>
          <label htmlFor="register-password">Пароль</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            aria-describedby="password-hint"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
          <p id="password-hint" className="field-hint">
            Не меньше 8 символов.
          </p>
          <label htmlFor="password-confirmation">Повторите пароль</label>
          <input
            id="password-confirmation"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={busy}
          />
          {message && (
            <p className="form-error" role="alert">
              {message}
            </p>
          )}
          <button
            className="button button-dark login-submit"
            type="submit"
            disabled={busy || loading}
          >
            {busy ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
            <ArrowUpRight size={19} />
          </button>
        </form>
        <p className="login-help">
          Уже есть аккаунт? <Link to="/login">Войти в аккаунт</Link>
        </p>
      </section>
    </main>
  );
}
