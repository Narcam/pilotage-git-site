import { Link } from 'react-router-dom';
import { formatAge } from '../../lib/freshness';
import { verdictBadgeClass } from '../../lib/gates';
import type { Gate } from '../../lib/schemas';

interface JournalEntryCardProps {
  gate: Gate;
  projectName: string;
  now: Date;
}

function dotClass(gate: Gate): string {
  if (gate.validator_verdict === 'NO-GO' || gate.human_recette === 'REFUSE') return 'gate-dot--nogo';
  if (gate.human_recette === 'EN_ATTENTE') return 'gate-dot--wait';
  return 'gate-dot--go';
}

/** Carte chronologique d'un passage (`gates.json`), repliable via `<details>` sur mobile et desktop. */
export function JournalEntryCard({ gate, projectName, now }: JournalEntryCardProps) {
  return (
    <article className="card gate-card">
      <span className={`gate-dot ${dotClass(gate)}`} aria-hidden="true" />
      <details className="journal-details" open>
        <summary className="journal-summary">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge--neutral mono">{gate.id}</span>
              <span className="font-semibold text-[var(--text-primary)]">{projectName}</span>
              <span className="badge badge--link mono">{gate.phase}</span>
              <span className="mono text-xs text-[var(--text-secondary)]">
                {gate.from_branch} → {gate.to_branch}
              </span>
              {gate.archived && <span className="badge badge--alert">Archivé</span>}
            </div>
            <span className="banner-sub">{formatAge(gate.created_at, now)}</span>
          </div>
        </summary>

        <div className="mt-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${verdictBadgeClass(gate.validator_verdict)}`}>
              @ag-web-validateur : {gate.validator_verdict}
            </span>
            <span className={`badge ${verdictBadgeClass(gate.human_recette)}`}>
              Recette : {gate.human_recette}
            </span>
            <span className="badge badge--neutral mono">{gate.commit_hash}</span>
            {gate.tag && <span className="badge badge--master mono">{gate.tag}</span>}
            {gate.linked_ticket_ids.map((tid) => (
              <span key={tid} className="badge badge--neutral mono">
                {tid}
              </span>
            ))}
          </div>
          {gate.notes && <p className="banner-sub">{gate.notes}</p>}
          <div>
            <Link to={`/projet/${gate.project_id}`} className="repo-title-link text-xs">
              Ouvrir la fiche projet →
            </Link>
          </div>
        </div>
      </details>
    </article>
  );
}
