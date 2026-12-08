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
  category: Category;
}

export function EventPoster({ category }: EventPosterProps) {
  const accent = CATEGORY_ACCENTS[category.slug] ?? 'var(--ink)';
  return (
    <div className="event-poster" style={{ background: accent }} aria-hidden="true">
      <span className="event-poster__category">{category.name}</span>
    </div>
  );
}
