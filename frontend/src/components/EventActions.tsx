import { useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteEvent, type ManagedEvent } from '../api/management';
export function EventActions({ entry, onDeleted }: { entry: ManagedEvent; manager: boolean; onSaved: (event: ManagedEvent) => void; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  async function remove() { try { await deleteEvent(entry.event.id, entry.version); onDeleted(); } catch { setError('Не удалось удалить мероприятие. Обновите список.'); } }
  return <div><Link to={`/manage/events/${entry.event.id}/edit`}>Редактировать</Link><button onClick={() => setConfirm(true)}>Удалить</button>{confirm && <div role="group" aria-label="Подтверждение удаления"><button onClick={() => void remove()}>Да, удалить</button><button onClick={() => setConfirm(false)}>Отмена</button></div>}{error && <p role="alert">{error}</p>}</div>;
}
