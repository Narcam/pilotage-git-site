import { formatAge } from '../../lib/freshness';
import type { BranchSnapshot, Project, RepositorySnapshot } from '../../lib/schemas';
import { BranchCommands } from './BranchCommands';

interface BranchColumnProps {
  branch: string;
  snapshot: BranchSnapshot | undefined;
  project: Project;
  repo: RepositorySnapshot | undefined;
  now: Date;
  panelId: string;
  hiddenOnMobile: boolean;
}

const BRANCH_META: Record<string, { role: string; cardClass: string; badgeClass: string }> = {
  dev: { role: 'Développement quotidien', cardClass: '', badgeClass: 'badge--dev' },
  validation: { role: 'Lot en recette', cardClass: 'card--val', badgeClass: 'badge--val' },
  master: { role: 'Production déployée', cardClass: 'card--master', badgeClass: 'badge--master' },
};

/** Colonne de comparaison pour une branche (`dev`, `validation`, `master`) dans la Fiche Projet. */
export function BranchColumn({
  branch,
  snapshot,
  project,
  repo,
  now,
  panelId,
  hiddenOnMobile,
}: BranchColumnProps) {
  const meta = BRANCH_META[branch] ?? { role: 'Branche', cardClass: '', badgeClass: 'badge--neutral' };
  const commits = (snapshot?.recent_commits.length
    ? snapshot.recent_commits
    : snapshot?.head
      ? [snapshot.head]
      : []
  ).slice(0, 5);
  const isCurrent = repo?.current_branch === branch;

  return (
    <article
      id={panelId}
      className={`card branch-col-card ${meta.cardClass}`}
      data-mobile-hidden={hiddenOnMobile ? 'true' : 'false'}
    >
      <div className="repo-card-head">
        <div className="flex items-center gap-2">
          <span className={`badge ${meta.badgeClass} mono`}>{branch}</span>
          {isCurrent && <span className="badge badge--neutral">Active</span>}
        </div>
        <span className="banner-sub">{meta.role}</span>
      </div>

      {branch === 'master' && (
        <p className="banner-sub mb-2">
          Tag déployé : <span className="mono">{repo?.latest_tag ?? 'aucun tag'}</span>
        </p>
      )}
      {branch === 'validation' && repo?.ahead.dev_vs_validation !== undefined && repo.ahead.dev_vs_validation !== null && (
        <p className="banner-sub mb-2">
          Écart dev → validation : <span className="mono">+{repo.ahead.dev_vs_validation}</span> commit(s)
        </p>
      )}
      {branch === 'master' && repo?.ahead.validation_vs_master !== undefined && repo.ahead.validation_vs_master !== null && (
        <p className="banner-sub mb-2">
          Écart validation → master : <span className="mono">+{repo.ahead.validation_vs_master}</span> commit(s)
        </p>
      )}

      <div className="commit-box">
        <h3 className="drawer-section">Derniers commits</h3>
        {commits.length === 0 ? (
          <p className="banner-sub">Aucun commit relevé sur cette branche.</p>
        ) : (
          <ul className="drawer-list">
            {commits.map((commit) => (
              <li key={commit.hash} className="meta-row">
                <span className="mono">{commit.short_hash}</span>
                <span className="min-w-0 flex-1 truncate">{commit.message}</span>
                <span className="banner-sub">{formatAge(commit.date, now)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mb-3">
        <h3 className="drawer-section">Working tree</h3>
        {!isCurrent ? (
          <p className="banner-sub">Branche non extraite.</p>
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

      <BranchCommands
        branch={branch}
        urlValidation={project.url_validation}
        headShortHash={snapshot?.head?.short_hash ?? null}
      />
    </article>
  );
}
