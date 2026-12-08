import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  changeEventStatus,
  deleteEvent,
  type EventStatus,
  type ManagedEvent,
} from '../api/management';
import { ApiError } from '../api/events';

export function EventActions({
  entry,
  manager,
  onSaved,
  onDeleted,
}: {
  entry: ManagedEvent;
  manager: boolean;
  onSaved: (entry: ManagedEvent) => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');

  function fail(failure: unknown) {
    setError(
      failure instanceof ApiError ? failure.message : 'Не удалось сохранить. Попробуйте ещё раз.',
    );
  }
  async function status(value: EventStatus) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      onSaved(await changeEventStatus(entry, value, note));
      setRejecting(false);
      setNote('');
      setMessage('Статус сохранён');
    } catch (failure) {
      fail(failure);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await deleteEvent(entry.event.id, entry.version);
      onDeleted();
    } catch (failure) {
      fail(failure);
    } finally {
      setBusy(false);
    }
  }
  function reject(event: FormEvent) {
    event.preventDefault();
    void status('REJECTED');
  }

  return (
    <div className="event-actions">
      <div className="event-buttons">
        <Link className="button button-light" to={`/manage/events/${entry.event.id}/participants`}>
          Участники
        </Link>
        {(manager || entry.status !== 'PENDING') && (
          <Link className="button button-light" to={`/manage/events/${entry.event.id}/edit`}>
            Редактировать
          </Link>
        )}
        {!manager && ['DRAFT', 'REJECTED'].includes(entry.status) && (
          <button
            className="button button-dark"
            disabled={busy}
            onClick={() => void status('PENDING')}
          >
            На модерацию
          </button>
        )}
        {manager && entry.status !== 'PUBLISHED' && (
          <button
            className="button button-dark"
            disabled={busy}
            onClick={() => void status('PUBLISHED')}
          >
            Опубликовать
          </button>
        )}
        {manager && entry.status === 'PENDING' && (
          <button
            className="button button-light"
            disabled={busy}
            onClick={() => {
              setRejecting(!rejecting);
              setDeleting(false);
            }}
          >
            Отклонить
          </button>
        )}
        {manager && entry.status === 'PUBLISHED' && (
          <button
            className="button button-light"
            disabled={busy}
            onClick={() => void status('DRAFT')}
          >
            Снять с публикации
          </button>
        )}
        <button
          className="text-button danger"
          disabled={busy}
          onClick={() => {
            setDeleting(!deleting);
            setRejecting(false);
          }}
        >
          Удалить
        </button>
      </div>
      {rejecting && (
        <form
          className="event-decision"
          onSubmit={reject}
          aria-label={`Отклонение ${entry.event.title}`}
        >
          <label htmlFor={`note-${entry.event.id}`}>Причина отклонения</label>
          <textarea
            id={`note-${entry.event.id}`}
            required
            maxLength={1000}
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={busy}
          />
          <button className="button button-dark" disabled={busy}>
            Отклонить заявку
          </button>
        </form>
      )}
      {deleting && (
        <div className="delete-confirmation" role="group" aria-label="Подтверждение удаления">
          <p>Удалить «{entry.event.title}» вместе с фотографией?</p>
          <button className="button button-danger" disabled={busy} onClick={() => void remove()}>
            Да, удалить
          </button>
          <button className="text-button" disabled={busy} onClick={() => setDeleting(false)}>
            Отмена
          </button>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
