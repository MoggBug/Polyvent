import { ArrowUpRight } from 'lucide-react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { AboutPage } from '../pages/AboutPage';
import { CatalogPage } from '../pages/CatalogPage';
import { EventPage } from '../pages/EventPage';

import { LoginPage } from '../pages/LoginPage';
import { AccountPage } from '../pages/AccountPage';
import { AccountMenu } from '../components/AccountMenu';
import { RequireAuth } from '../auth/RequireAuth';
import { RegisterPage } from '../pages/RegisterPage';
import { AdminPage } from '../pages/AdminPage';
import { EventManagementPage } from '../pages/EventManagementPage';
import { EventEditorPage } from '../pages/EventEditorPage';
import { MyEventsPage } from '../pages/MyEventsPage';
import { EventParticipantsPage } from '../pages/EventParticipantsPage';

import { useAuth } from '../auth/AuthContext';

export function App() {
  const { user } = useAuth();
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        К содержимому
      </a>
      <header className="site-header container">
        <Link className="brand" to="/" aria-label="PolEvent — главная">
          <img src="/favicon.svg" alt="" width="36" height="36" />
          <span>
            pol<span>event</span>
            <i aria-hidden="true">↗</i>
          </span>
        </Link>
        <nav aria-label="Основная навигация">
          <NavLink to="/" end>
            Главная
          </NavLink>
          <NavLink to="/events">Афиша</NavLink>
          <NavLink to="/about">О сервисе</NavLink>
        <NavLink to="/account">Кабинет</NavLink>
{user?.role === 'ORGANIZER' && <NavLink to="/organizer">Организатору</NavLink>}
{user?.role === 'MODERATOR' && <NavLink to="/moderation">Модерация</NavLink>}
{user?.role === 'ADMIN' && <NavLink to="/admin">Пользователи</NavLink>}
{user && user.role !== 'STUDENT' && <NavLink to="/manage/events">События</NavLink>}
{user && <NavLink to="/my-events">Мои мероприятия</NavLink>}
</nav>
        <a className="campus-link" href="https://www.ystu.ru/" target="_blank" rel="noreferrer">
          КАМПУС ЯГТУ
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <AccountMenu />
      </header>
      <div id="main-content" tabIndex={-1}>
        <Routes>
<Route path="/login" element={<LoginPage />} />
<Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
<Route path="/organizer" element={<RequireAuth role="ORGANIZER"><AccountPage area="organizer" /></RequireAuth>} />
<Route path="/moderation" element={<RequireAuth role="MODERATOR"><AccountPage area="moderation" /></RequireAuth>} />
<Route path="/register" element={<RegisterPage />} />
<Route path="/admin" element={<RequireAuth role="ADMIN"><AdminPage /></RequireAuth>} />
<Route path="/manage/events" element={<RequireAuth roles={['ORGANIZER','MODERATOR']}><EventManagementPage /></RequireAuth>} />
<Route path="/manage/events/new" element={<RequireAuth roles={['ORGANIZER','MODERATOR']}><EventEditorPage key="new" /></RequireAuth>} />
<Route path="/manage/events/:id/edit" element={<RequireAuth roles={['ORGANIZER','MODERATOR']}><EventEditorPage /></RequireAuth>} />
<Route path="/my-events" element={<RequireAuth><MyEventsPage /></RequireAuth>} />
<Route path="/manage/events/:id/participants" element={<RequireAuth roles={['ORGANIZER','MODERATOR']}><EventParticipantsPage /></RequireAuth>} />

          <Route
            path="/"
            element={
              <main className="container welcome-page">
                <div className="eyebrow">ВНЕУЧЕБНАЯ ЖИЗНЬ ЯГТУ</div>
                <h1>
                  Вне пар.
                  <br />
                  <span>Внутри кампуса.</span>
                </h1>
                <p>
                  Встречи, открытия и свои люди — всё рядом. PolEvent объединяет внеучебную жизнь
                  университета в одном месте.
                </p>
                <div className="welcome-actions">
                  <Link className="button" to="/events">
                    Смотреть афишу
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                  <Link className="text-link" to="/about">
                    О сервисе
                  </Link>
                </div>
              </main>
            }
          />
          <Route path="/events" element={<CatalogPage />} />
          <Route path="/events/:id" element={<EventPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="*"
            element={
              <main className="container detail-page">
                <h1>Страница не найдена</h1>
                <Link className="text-link" to="/">
                  На главную
                </Link>
              </main>
            }
          />
        </Routes>
      </div>
      <footer className="site-footer container">
        <Link className="footer-brand" to="/">
          polevent<span aria-hidden="true">↗</span>
        </Link>
        <span>Жизнь между парами.</span>
        <span className="footer-campus">Ярославский государственный технический университет</span>
      </footer>
    </div>
  );
}
