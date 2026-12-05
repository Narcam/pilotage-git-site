import { useUi } from '../../hooks/useUi';
import { formatAge } from '../../lib/freshness';
import { getProjectGates, verdictBadgeClass } from '../../lib/gates';
import type { Gate, Project } from '../../lib/schemas';

interface ProjectGatesProps {
  project: Project;
  gates: readonly Gate[];
  now: Date;
}

/** Liste chronologique des passages (`gates.json`) du projet avec bouton de consignation. */
export function ProjectGates({ project, gates, now }: ProjectGatesProps) {
  const ui = useUi();
  const list = getProjectGates(gates, project.id);

  return (
    <section className="card" aria-label="Passages et tags">
      <div className="repo-card-head mb-3">
        <h2 className="state-title m-0">Passages &amp; Tags</h2>
        {project.type === 'app-3-branches' && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => ui.open({ type: 'add-gate', projectId: project.id })}
          >
            Consigner un passage
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="banner-sub">Aucun passage consigné pour ce projet.</p>
      ) : (
        <ul className="drawer-list flex flex-col gap-3">
          {list.map((gate) => (
            <li key={gate.id} className="commit-box m-0 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge--neutral mono">{gate.id}</span>
                  <span className="badge badge--link mono">{gate.phase}</span>
                  <span className="mono text-xs">
                    {gate.from_branch} → {gate.to_branch}
                  </span>
                  <span className="mono banner-sub">{gate.commit_hash}</span>
                  {gate.tag && <span className="badge badge--master mono">{gate.tag}</span>}
                </div>
                <span className="banner-sub">{formatAge(gate.created_at, now)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge ${verdictBadgeClass(gate.validator_verdict)}`}>
                  @ag-web-validateur : {gate.validator_verdict}
                </span>
                <span className={`badge ${verdictBadgeClass(gate.human_recette)}`}>
                  Recette : {gate.human_recette}
                </span>
                {gate.linked_ticket_ids.map((tid) => (
                  <span key={tid} className="badge badge--neutral mono">
                    {tid}
                  </span>
                ))}
              </div>
              {gate.notes && <p className="banner-sub">{gate.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
