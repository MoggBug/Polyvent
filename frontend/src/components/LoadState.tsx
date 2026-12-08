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
