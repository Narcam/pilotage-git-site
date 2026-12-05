import { Link } from 'react-router-dom';
import { useWorkspace } from '../../hooks/useWorkspace';
import { formatAge, isSnapshotStale } from '../../lib/freshness';

/**
 * Pilule Snapshot (desktop) + indicateur compact visible sur mobile dès que le relevé a plus de 24 h
 * ou qu'une alerte autosync est active.
 */
export function SnapshotIndicators() {
  const { data, now } = useWorkspace();
  const snapshot = data?.snapshot;
  if (!snapshot) return null;

  const stale = isSnapshotStale(snapshot.generated_at, now);
  const hasAlert = snapshot.autosync.alerts.length > 0;
  const age = formatAge(snapshot.generated_at, now);

  return (
    <>
      <span className={`snapshot-pill hide-mobile ${stale ? 'snapshot-pill--stale' : 'snapshot-pill--ok'}`} role="status">
        <span className="dot" aria-hidden="true" />
        {stale ? `Snapshot ancien · ${age}` : `Relevé local · ${age}`}
      </span>
      {(stale || hasAlert) && (
        <Link
          to="/"
          className={`badge mobile-only ${stale ? 'badge--val' : 'badge--alert'}`}
          aria-label={`Relevé Git : ${age}${hasAlert ? ', alerte autosync active' : ''}. Ouvrir le portefeuille`}
        >
          {stale ? '> 24 h' : 'Alerte'}
        </Link>
      )}
    </>
  );
}
