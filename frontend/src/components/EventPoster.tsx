import type { Category } from '../api/events';

const CATEGORY_ACCENTS: Record<string, string> = {
  culture: '#c65f8a',
  science: '#4f79c6',
  sport: '#e9663c',
  community: '#4f9c6f',
  career: '#8a6fc6',
  volunteer: '#c69a4f',
};

interface EventPosterProps {
  category: Category | string;
  photoUrl?: string | null;
  alt?: string;
}

export function EventPoster({ category, photoUrl, alt = 'Обложка мероприятия' }: EventPosterProps) {
  if (photoUrl) return <img className="event-poster event-photo" src={photoUrl} alt={alt} loading="lazy" />;
  const slug = typeof category === 'string' ? category : category.slug;
  const name = typeof category === 'string' ? ({ culture: 'Культура', science: 'Наука и технологии', sport: 'Спорт', community: 'Сообщество', career: 'Карьера', volunteer: 'Волонтёрство' }[slug] ?? slug) : category.name;
  const accent = CATEGORY_ACCENTS[slug] ?? 'var(--ink)';
  return (
    <div className="event-poster" style={{ background: accent }} aria-hidden="true">
      <span className="event-poster__category">{name}</span>
    </div>
  );
}
