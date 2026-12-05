import { Link } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildSyncCodeCommand } from '../../lib/commands';
import { formatAge } from '../../lib/freshness';
import { getLatestBranchGate, verdictBadgeClass } from '../../lib/gates';
import type { BranchTarget, WorkspaceData } from '../../types';
import { CopyButton } from '../ui/CopyButton';
import { ExpandableText } from '../ui/ExpandableText';
import { Modal } from '../ui/Modal';
import { BranchCommands } from './BranchCommands';

function DrawerBody({ target, data, now }: { target: BranchTarget; data: WorkspaceData; now: Date }) {
  const ui = useUi();
  const project = data.projectsFile.projects.find((item) => item.id === target.projectId);
  if (!project) return <p className="dialog-body banner-sub">Projet introuvable.</p>;

  const repo = data.snapshot?.repositories.find((item) => item.project_id === project.id);
  const branch = repo?.branches[target.branch];
  const recent = branch?.recent_commits ?? [];
  const commits = (recent.length > 0 ? recent : branch?.head ? [branch.head] : []).slice(0, 5);
  const tickets = data.ticketsFile.tickets.filter(
    (ticket) => !ticket.archived && ticket.project_id === project.id && ticket.linked_branch === target.branch,
  );
  const latestGate = getLatestBranchGate(data.gatesFile.gates, project.id, target.branch);
  const recetteUrl =
    target.branch === 'validation' ? project.url_validation : target.branch === 'master' ? project.url_prod : null;
  const isCurrent = repo?.current_branch === target.branch;
  const defaultFrom = target.branch === 'validation' ? 'validation' : 'dev';

  return (
    <div className="dialog-body">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="banner-sub">
          <span
            className={`badge badge--${target.branch === 'dev' ? 'dev' : target.branch === 'master' ? 'master' : 'val'}`}
          >
            {target.branch}
          </span>{' '}
          {project.name}
        </p>
        {project.type === 'app-3-branches' && (
          <CopyButton
            value={buildSyncCodeCommand(project.local_path)}
            label="Copier sync_code.bat"
            ariaLabel={`Copier sync_code.bat pour ${project.name}`}
          />
        )}
      </div>

      <div>
        <h3 className="drawer-section">Dernier passage (gates.json)</h3>
        {latestGate ? (
          <div className="commit-box flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge--neutral mono">{latestGate.phase}</span>
              <span className="mono banner-sub">
                {latestGate.from_branch} → {latestGate.to_branch}
              </span>
              <span className={`badge ${verdictBadgeClass(latestGate.validator_verdict)}`}>
                Validateur : {latestGate.validator_verdict}
              </span>
              <span className={`badge ${verdictBadgeClass(latestGate.human_recette)}`}>
                Recette : {latestGate.human_recette}
              </span>
            </div>
            {latestGate.notes && <p className="banner-sub">{latestGate.notes}</p>}
          </div>
        ) : (
          <p className="banner-sub">Aucun passage consigné pour cette branche.</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {project.type === 'app-3-branches' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => ui.open({ type: 'add-gate', projectId: project.id, defaultFromBranch: defaultFrom })}
            >
              Consigner un passage
            </button>
          )}
          <Link to={`/projet/${project.id}`} className="repo-title-link text-xs" onClick={ui.close}>
            Ouvrir la fiche projet →
          </Link>
        </div>
      </div>

      <div>
        <h3 className="drawer-section">Commits récents</h3>
        {commits.length === 0 ? (
          <p className="banner-sub">Aucun commit dans le relevé.</p>
        ) : (
          <ul className="drawer-list">
            {commits.map((commit) => (
              <li key={commit.hash} className="meta-row meta-row--commit">
                <span className="mono shrink-0">{commit.short_hash}</span>
                <ExpandableText text={commit.message} className="flex-1" />
                <span className="banner-sub shrink-0">{formatAge(commit.date, now)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="drawer-section">Working tree</h3>
        {!isCurrent ? (
          <p className="banner-sub">Branche non extraite : working tree non applicable.</p>
        ) : repo.dirty_files.length === 0 ? (
          <p className="banner-sub">Propre : aucun fichier modifié.</p>
        ) : (
          <ul className="drawer-list">
            {repo.dirty_files.map((file) => (
              <li key={file} className="mono banner-sub">
                {file}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="drawer-section">Tickets liés</h3>
        {tickets.length === 0 ? (
          <p className="banner-sub">Aucun ticket lié à cette branche.</p>
        ) : (
          <ul className="drawer-list">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="meta-row">
                <span className="badge badge--link mono">{ticket.id}</span>
                <span className="min-w-0 flex-1">{ticket.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {recetteUrl && (
        <div>
          <h3 className="drawer-section">{target.branch === 'master' ? 'Production' : 'Recette locale'}</h3>
          <a className="repo-title-link mono" href={recetteUrl} target="_blank" rel="noreferrer noopener">
            {recetteUrl}
          </a>
        </div>
      )}

      <div>
        <h3 className="drawer-section">Commandes PowerShell à copier</h3>
        <BranchCommands project={project} branch={target.branch} repo={repo} />
      </div>
      <p className="banner-sub">Lecture seule — aucune modification directe du dépôt Git.</p>
    </div>
  );
}

/** Tiroir latéral de branche (Radix Dialog) : dernier verdict, commits, working tree, tickets, commandes. */
export function BranchDrawer() {
  const { active } = useUi();
  const { data, now } = useWorkspace();
  if (active?.type !== 'branch' || !data) return null;

  const project = data.projectsFile.projects.find((item) => item.id === active.target.projectId);
  return (
    <Modal
      variant="drawer"
      title={`${project?.name ?? 'Projet'} › ${active.target.branch}`}
      description="Détail en lecture seule de la branche : verdict, commits récents, working tree, tickets liés et commandes copiables."
    >
      <DrawerBody target={active.target} data={data} now={now} />
    </Modal>
  );
}
