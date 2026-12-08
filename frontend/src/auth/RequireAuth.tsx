import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../api/auth';
import { LoadError } from '../components/LoadState';
import { useAuth } from './AuthContext';

export function RequireAuth({
  children,
  role,
  roles,
}: {
  children: ReactNode;
  role?: Role;
  roles?: Role[];
}) {
  const { user, loading, error, retry } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <main className="container detail-page" role="status">
        Проверяем вход…
      </main>
    );
  if (error)
    return (
      <main className="container detail-page">
        <LoadError retry={retry} />
      </main>
    );
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  const allowed = roles || (role ? [role] : null);
  if (allowed && !allowed.includes(user.role) && user.role !== 'ADMIN') {
    return (
      <main className="container detail-page access-denied">
        <span className="eyebrow">ДОСТУП ОГРАНИЧЕН</span>
        <h1>Этот раздел доступен другой роли</h1>
        <p>Вы можете вернуться в свой профиль или выбрать мероприятие в афише.</p>
        <Link className="button button-dark" to="/account">
          Мой профиль
        </Link>
      </main>
    );
  }
  return children;
}
