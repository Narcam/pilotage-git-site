import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { buildMonoSyncCommand, buildSyncCodeCommand } from '../../lib/commands';
import type { RepoView } from '../../lib/portfolio';
import { CopyButton } from '../ui/CopyButton';

const PILL_CLASS: Record<string, string> = { dev: 'dev', validation: 'val', master: 'master' };

function aheadFor(view: RepoView, branch: string): number {
  if (branch === 'dev') return view.repo?.ahead.dev_vs_validation ?? 0;
  if (branch === 'validation') return view.repo?.ahead.validation_vs_master ?? 0;
  return 0;
}

/** Carte dépôt : 3 branches cliquables pour les apps, simple badge `master` pour les mono-branche. */
export function RepoCard({ view }: { view: RepoView }) {
  const ui = useUi();
  const { project, repo, alert, isApp } = view;
  const dirty = repo?.dirty_files.length ?? 0;
  const head = repo?.branches.master?.head;

  return (
    <article className={`card ${alert ? 'card--alert' : ''}`}>
      <div className="repo-card-head">
        <Link to={`/projet/${project.id}`} className="repo-title-link">
          {project.name}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {project.archived && <span className="badge badge--alert">Archivé</span>}
          <span className={`badge ${isApp ? 'badge--link' : 'badge--neutral'}`}>
            {isApp ? 'APP · 3 BRANCHES' : project.autosync ? 'Mono-branche · autosync.bat' : 'Mono-branche'}
          </span>
        </div>
      </div>
      {project.data_path && <p className="repo-path">Données : {project.data_path}</p>}

      {isApp ? (
        <div className="branch-rail" role="group" aria-label={`Branches de ${project.name}`}>
          {project.branches.map((branch, index) => {
            const ahead = aheadFor(view, branch);
            return (
              <Fragment key={branch}>
                {index > 0 && (
                  <span className="rail-arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <button
                  type="button"
                  className={`branch-pill branch-pill--${PILL_CLASS[branch] ?? 'dev'}`}
                  onClick={() => ui.open({ type: 'branch', target: { projectId: project.id, branch } })}
                >
                  {ahead > 0 ? `${branch} (+${ahead})` : branch}
                </button>
              </Fragment>
            );
          })}
        </div>
      ) : (
        <div className="branch-rail">
          <span className="badge badge--master mono">master</span>
          {head && (
            <span className="repo-path mb-0">
              {head.short_hash} · {head.message}
            </span>
          )}
        </div>
      )}

      <div className="repo-signals">
        {!repo && <span className="badge badge--neutral">Aucun relevé Git</span>}
        {dirty > 0 && <span className="badge badge--val">{dirty} fichier(s) modifié(s)</span>}
        {repo?.latest_tag && (
          <span className="badge badge--master mono" title={repo.latest_tag}>
            {repo.latest_tag}
          </span>
        )}
        {alert && <span className="badge badge--alert">Alerte autosync</span>}
        {repo && dirty === 0 && !alert && <span className="badge badge--neutral">Working tree propre</span>}
        {isApp ? (
          <CopyButton
            value={buildSyncCodeCommand(project.local_path)}
            label="Copier sync_code.bat"
            ariaLabel={`Copier sync_code.bat pour ${project.name}`}
          />
        ) : (
          <CopyButton
            value={buildMonoSyncCommand(project.local_path)}
            label="Copier autosync.bat"
            ariaLabel={`Copier autosync.bat pour ${project.name}`}
          />
        )}
      </div>
    </article>
  );
}
