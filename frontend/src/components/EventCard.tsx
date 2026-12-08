import { CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type CampusEvent, formatCampusDateTime } from '../api/events';
import { EventPoster } from './EventPoster';

interface EventCardProps {
  event: CampusEvent;
}

export function EventCard({ event }: EventCardProps) {
  return (
    <Link className="event-card" to={`/events/${event.id}`}>
      <EventPoster category={event.category} photoUrl={event.photoUrl} alt={`Обложка: ${event.title}`} />
      <div className="event-card__body">
        <h2 className="event-card__title">{event.title}</h2>
        <p className="event-card__meta">
          <CalendarDays size={15} aria-hidden="true" />
          <time dateTime={event.startsAt}>{formatCampusDateTime(event.startsAt)}</time>
        </p>
        <p className="event-card__meta">
          <MapPin size={15} aria-hidden="true" />
          <span>{event.location}</span>
        </p>
      </div>
    </Link>
  );
}
