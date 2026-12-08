import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getManagedEvent, saveEvent, type ManagedEvent } from '../api/management';
import { ApiError, getCategories, type Category } from '../api/events';
import { useAuth } from '../auth/AuthContext';
import { LoadError } from '../components/LoadState';

export function EventEditorPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const manager = user?.role === 'ADMIN' || user?.role === 'MODERATOR';
  const [entry, setEntry] = useState<ManagedEvent | null>(null);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    organizerName: user?.displayName || '',
    socialPostUrl: '',
    startsAt: '',
    categoryId: '',
    removePhoto: false,
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getCategories(controller.signal),
      id ? getManagedEvent(id, controller.signal) : Promise.resolve(null),
    ])
      .then(([items, saved]) => {
        setCategories(items);
        setEntry(saved);
        if (saved)
          setForm({
            title: saved.event.title,
            description: saved.event.description,
            location: saved.event.location,
            organizerName: saved.event.organizerName,
            socialPostUrl: saved.event.socialPostUrl || '',
            startsAt: new Date(new Date(saved.event.startsAt).getTime() + 3 * 3600000)
              .toISOString()
              .slice(0, 16),
            categoryId: String(saved.event.category.id),
            removePhoto: false,
          });
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.status : 500);
      });
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function field(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await saveEvent(
        entry?.event.id ?? null,
        {
          ...form,
          socialPostUrl: form.socialPostUrl.trim(),
          categoryId: Number(form.categoryId),
          version: entry?.version,
          startsAt: new Date(`${form.startsAt}:00+03:00`).toISOString(),
        },
        file,
      );
      navigate('/manage/events', { replace: true, state: { message: 'Мероприятие сохранено' } });
    } catch (failure) {
      setMessage(
        failure instanceof ApiError
          ? failure.message
          : 'Не удалось сохранить мероприятие. Попробуйте ещё раз.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (error === 404 || error === 403 || error === 401)
    return (
      <main className="container detail-page">
        <h1>Мероприятие недоступно</h1>
        <p>Оно удалено или у вас нет прав на его изменение.</p>
        <Link to="/manage/events">К списку мероприятий</Link>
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
  if (!categories)
    return (
      <main className="container detail-page" role="status">
        Загружаем форму…
      </main>
    );
  if (!manager && entry?.status === 'PENDING')
    return (
      <main className="container detail-page">
        <h1>Событие на модерации</h1>
        <p>Дождитесь решения, прежде чем менять заявку.</p>
        <p>
          <Link to={`/manage/events/${entry.event.id}/participants`}>Участники мероприятия</Link>
        </p>
        <Link to="/manage/events">К списку мероприятий</Link>
      </main>
    );
  const photo = preview || (!form.removePhoto && entry?.event.photoUrl);

  return (
    <main className="container event-editor-page">
      <Link className="back-link" to="/manage/events">
        <ArrowLeft size={17} />К мероприятиям
      </Link>
      <span className="eyebrow">{id ? 'РЕДАКТИРОВАНИЕ' : 'НОВОЕ СОБЫТИЕ'}</span>
      <h1>{id ? 'Редактировать мероприятие' : 'Создать мероприятие'}</h1>
      {entry && (
        <Link className="button button-light" to={`/manage/events/${entry.event.id}/participants`}>
          Участники мероприятия
        </Link>
      )}
      {!manager && entry?.status === 'PUBLISHED' && (
        <p className="moderation-note">
          После сохранения событие станет черновиком и исчезнет из афиши до повторного одобрения.
        </p>
      )}
      <form
        className="event-editor"
        onSubmit={(event) => void submit(event)}
        aria-label="Мероприятие"
      >
        <fieldset disabled={busy}>
          <legend className="sr-only">Данные мероприятия</legend>
          <label htmlFor="event-title">Название</label>
          <input
            id="event-title"
            required
            maxLength={255}
            value={form.title}
            onChange={(event) => field('title', event.target.value)}
          />
          <label htmlFor="event-description">Описание</label>
          <textarea
            id="event-description"
            required
            maxLength={10000}
            rows={6}
            value={form.description}
            onChange={(event) => field('description', event.target.value)}
          />
          <div className="editor-columns">
            <div>
              <label htmlFor="event-category">Категория</label>
              <select
                id="event-category"
                required
                value={form.categoryId}
                onChange={(event) => field('categoryId', event.target.value)}
              >
                <option value="">Выберите категорию</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="event-date">Дата и время (Москва)</label>
              <input
                id="event-date"
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(event) => field('startsAt', event.target.value)}
              />
            </div>
          </div>
          <label htmlFor="event-location">Место проведения</label>
          <input
            id="event-location"
            required
            maxLength={255}
            value={form.location}
            onChange={(event) => field('location', event.target.value)}
          />
          <label htmlFor="event-organizer">Организатор</label>
          <input
            id="event-organizer"
            required
            maxLength={255}
            value={form.organizerName}
            onChange={(event) => field('organizerName', event.target.value)}
          />
          <label htmlFor="event-social-post">Ссылка на пост в соцсетях (необязательно)</label>
          <input
            id="event-social-post"
            type="url"
            maxLength={2048}
            placeholder="https://vk.com/wall-123456_789"
            aria-describedby="event-social-post-hint"
            value={form.socialPostUrl}
            onChange={(event) => field('socialPostUrl', event.target.value)}
          />
          <p id="event-social-post-hint" className="field-hint">
            Ссылка на запись на стене или пост в сообществе, начинающаяся с http:// или https://.
            Можно оставить пустым.
          </p>
          <label htmlFor="event-photo">Фотография-обложка</label>
          <input
            ref={photoInput}
            id="event-photo"
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => {
              const selected = event.target.files?.[0] || null;
              if (selected && (selected.size === 0 || selected.size > 5 * 1024 * 1024)) {
                setMessage('Выберите фото размером до 5 МБ');
                event.target.value = '';
                return;
              }
              setFile(selected);
              setPreview(selected ? URL.createObjectURL(selected) : '');
              setForm((current) => ({ ...current, removePhoto: false }));
              setMessage('');
            }}
          />
          <p className="field-hint">
            JPEG или PNG, до 5 МБ и 16 мегапикселей. Фото появится в афише и карточке события.
          </p>
          {photo && (
            <div className="editor-photo">
              <img src={photo} alt="Предпросмотр обложки" />
              <button
                className="text-button danger"
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview('');
                  setForm((current) => ({ ...current, removePhoto: true }));
                  if (photoInput.current) photoInput.current.value = '';
                }}
              >
                Убрать фото
              </button>
            </div>
          )}
          {message && (
            <p className="form-error" role="alert">
              {message}
            </p>
          )}
          <div className="event-buttons">
            <button className="button button-dark" type="submit">
              {busy ? 'Сохраняем…' : entry ? 'Сохранить изменения' : 'Сохранить черновик'}
            </button>
            <Link className="button button-light" to="/manage/events">
              Отмена
            </Link>
          </div>
        </fieldset>
      </form>
    </main>
  );
}
