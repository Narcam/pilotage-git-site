interface EmptyStateProps {
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Chargement en cours" className="repo-grid">
      <span className="sr-only">Chargement en cours…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="card" aria-hidden="true">
          <div className="skeleton h-4 w-2/5" />
          <div className="skeleton mt-3 h-3 w-4/5" />
          <div className="skeleton mt-4 h-8 w-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="state-box">
      <h2 className="state-title">{title}</h2>
      <p className="banner-sub mb-4">{text}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/** État d'erreur lisible (message court, jamais de stack trace) avec relance réellement câblée. */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state-box" role="alert">
      <h2 className="state-title">Impossible de charger les données</h2>
      <p className="banner-sub mb-4">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Réessayer
      </button>
    </div>
  );
}
