import { ArrowRight, CalendarDays, RefreshCw } from 'lucide-react';

export function LoadingEvents() {
  return (
    <div className="event-grid" role="status" aria-label="Загружаем мероприятия">
      {[0, 1, 2].map((number) => (
        <div className="skeleton-card" key={number}>
          <div />
          <span />
          <span />
        </div>
      ))}
      <span className="sr-only">Загружаем мероприятия…</span>
    </div>
  );
}

export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="state-panel" role="alert">
      <RefreshCw size={32} strokeWidth={1.5} />
      <h3>Не удалось загрузить мероприятия</h3>
      <p>Проверьте соединение и попробуйте ещё раз.</p>
      <button className="button button-dark" onClick={retry}>
        Попробовать снова
        <ArrowRight size={17} />
      </button>
    </div>
  );
}

export function EmptyEvents({ reset }: { reset: () => void }) {
  return (
    <div className="state-panel">
      <CalendarDays size={36} strokeWidth={1.3} />
      <h3>Пока нет подходящих событий</h3>
      <p>Попробуйте другую дату или посмотрите все категории.</p>
      <button className="button button-dark" onClick={reset}>
        Сбросить фильтры
        <ArrowRight size={17} />
      </button>
    </div>
  );
}

import { LoaderCircle, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { ApiError } from '../api/events';

type LoadStatus = 'loading' | 'error' | 'ready';

interface LoadStateProps {
  status: LoadStatus;
  error?: ApiError | null;
  onRetry?: () => void;
  children?: ReactNode;
}

export function LoadState({ status, error, onRetry, children }: LoadStateProps) {
  if (status === 'loading') {
    return (
      <div className="load-state" role="status">
        <LoaderCircle className="load-state__spinner" size={28} aria-hidden="true" />
        <span>Загружаем…</span>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="load-state load-state--error" role="alert">
        <p className="load-state__title">Не удалось загрузить данные</p>
        {error?.message ? <p className="load-state__details">{error.message}</p> : null}
        {onRetry ? (
          <button type="button" className="load-state__retry" onClick={onRetry}>
            <RotateCw size={16} aria-hidden="true" />
            Повторить
          </button>
        ) : null}
      </div>
    );
  }
  return <>{children}</>;
}
