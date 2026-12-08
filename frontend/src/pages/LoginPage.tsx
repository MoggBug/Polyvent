import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/events';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registration = location.state as { registered?: boolean; username?: string } | null;
  const [username, setUsername] = useState(registration?.username || '');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const requested = (location.state as { from?: string } | null)?.from;
  const destination =
    requested && (['/account', '/organizer', '/moderation', '/admin', '/my-events', '/manage/events', '/manage/events/new'].includes(requested) || /^\/events\/[0-9]+$/.test(requested) || /^\/manage\/events\/[0-9]+\/(edit|participants)$/.test(requested))
      ? requested
      : '/account';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await signIn(username, password);
      setPassword('');
      navigate(destination, { replace: true });
    } catch (failure) {
      setMessage(
        failure instanceof ApiError && failure.status === 401
          ? 'Неверный логин или пароль. Проверьте данные и попробуйте ещё раз.'
          : 'Не удалось войти. Проверьте подключение и попробуйте ещё раз.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!loading && user) return <Navigate to={destination} replace />;

  return (
    <main className="container auth-page">
      <Link className="back-link" to="/">
        <ArrowLeft size={17} />К афише
      </Link>
      <div className="auth-layout">
        <section className="auth-intro">
          <span className="eyebrow">
            <span className="status-dot" />
            ТВОЙ КАМПУС. ТВОИ ЛЮДИ.
          </span>
          <h1>
            Жизнь между парами.
            <br />
            <span>С твоим участием.</span>
          </h1>
          <p>Встречи, новые знакомства и события, ради которых хочется остаться в кампусе.</p>
          <div className="auth-illustration" aria-hidden="true">
            <span className="auth-orbit orbit-one" />
            <span className="auth-orbit orbit-two" />
            <span className="auth-symbol">
              <ArrowUpRight size={84} strokeWidth={1.4} />
            </span>
            <span className="auth-sticker">УВИДИМСЯ В КАМПУСЕ ↗</span>
          </div>
        </section>
        <section className="login-panel" aria-labelledby="login-heading">
          <span className="login-icon">
            <KeyRound size={25} />
          </span>
          <span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
          <h2 id="login-heading">С возвращением</h2>
          <p className="login-description">Войди, чтобы продолжить знакомство с кампусом.</p>
          {registration?.registered && (
            <p className="form-success" role="status">
              Аккаунт создан. Войдите с новым логином и паролем.
            </p>
          )}
          <form onSubmit={(event) => void submit(event)} aria-label="Вход в аккаунт">
            <label htmlFor="username">Логин</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={64}
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={busy}
            />
            <label htmlFor="password">Пароль</label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
                aria-pressed={visible}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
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
              {busy ? 'Входим…' : 'Войти'}
              <ArrowUpRight size={19} />
            </button>
          </form>
          <p className="login-help">
            Нет аккаунта? <Link to="/register">Создать аккаунт</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
