import { useState } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildSyncCodeCommand } from '../../lib/commands';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { CopyButton } from '../ui/CopyButton';

interface ProjectHeaderProps {
  project: Project;
  repo: RepositorySnapshot | undefined;
}

/** En-tête de Fiche Projet : tripartition Code / Pilotage / Données, liens, actions et archivage réversible. */
export function ProjectHeader({ project, repo }: ProjectHeaderProps) {
  const ui = useUi();
  const { updateProject } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isApp = project.type === 'app-3-branches';

  const toggleArchive = async () => {
    setBusy(true);
    setError(null);
    const result = await updateProject({ ...project, archived: !project.archived });
    setBusy(false);
    if (!result.ok) setError(result.message);
  };

  return (
    <section className="card project-header-card" aria-label="Synthèse du dépôt">
      <div className="project-header-top">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`badge ${isApp ? 'badge--link' : 'badge--neutral'}`}>
            {isApp ? 'APP · 3 BRANCHES' : project.autosync ? 'Mono-branche · autosync.bat' : 'Mono-branche'}
          </span>
          {repo?.current_branch && (
            <span className="badge badge--dev mono">Branche active : {repo.current_branch}</span>
          )}
          {repo?.latest_tag && <span className="badge badge--master mono">Tag : {repo.latest_tag}</span>}
          {project.archived && <span className="badge badge--alert">Archivé</span>}
        </div>
        <div className="filter-group">
          {project.url_validation && (
            <a className="btn btn-sm" href={project.url_validation} target="_blank" rel="noreferrer noopener">
              Recette locale ↗
            </a>
          )}
          {project.url_prod && (
            <a className="btn btn-sm" href={project.url_prod} target="_blank" rel="noreferrer noopener">
              Production ↗
            </a>
          )}
          {isApp && (
            <CopyButton
              value={buildSyncCodeCommand(project.local_path)}
              label="Copier sync_code.bat"
              ariaLabel={`Copier sync_code.bat pour ${project.name}`}
            />
          )}
          {isApp && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => ui.open({ type: 'add-gate', projectId: project.id })}
            >
              Consigner un passage
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy}
            onClick={toggleArchive}
          >
            {project.archived ? 'Désarchiver' : 'Archiver'}
          </button>
        </div>
      </div>

      <dl className="tripartition-grid">
        <div>
          <dt className="drawer-section">Code (dépôt Git)</dt>
          <dd className="repo-path mono m-0">{project.local_path}</dd>
        </div>
        {project.pilotage_path && (
          <div>
            <dt className="drawer-section">Pilotage Hub (dépôt Git)</dt>
            <dd className="repo-path mono m-0">{project.pilotage_path}</dd>
          </div>
        )}
        {project.data_path && (
          <div>
            <dt className="drawer-section">Données Drive</dt>
            <dd className="repo-path mono m-0">{project.data_path}</dd>
          </div>
        )}
      </dl>

      {error && (
        <p className="field-error mt-3" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
