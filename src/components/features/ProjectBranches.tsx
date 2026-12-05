import { useId, useState } from 'react';
import { AUTOSYNC_COMMAND, buildDiagnosticCommands } from '../../lib/commands';
import { formatAge } from '../../lib/freshness';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { CommandBlock } from '../ui/CommandBlock';
import { Tabs } from '../ui/Tabs';
import { BranchColumn } from './BranchColumn';

interface ProjectBranchesProps {
  project: Project;
  repo: RepositorySnapshot | undefined;
  now: Date;
}

/** Comparaison des branches : 3 colonnes + onglets mobiles pour apps 3 branches, vue dédiée pour mono-branche. */
export function ProjectBranches({ project, repo, now }: ProjectBranchesProps) {
  const [activeTab, setActiveTab] = useState(project.branches[0] ?? 'dev');
  const prefix = useId();

  if (project.type === 'mono-branche') {
    const branchName = project.branches[0] ?? 'master';
    const snapshot = repo?.branches[branchName];
    const commits = (snapshot?.recent_commits.length
      ? snapshot.recent_commits
      : snapshot?.head
        ? [snapshot.head]
        : []
    ).slice(0, 5);
    const diagnostics = buildDiagnosticCommands(project.local_path);

    return (
      <section className="card mb-4" aria-label="Dépôt mono-branche">
        <div className="repo-card-head">
          <div className="flex items-center gap-2">
            <span className="badge badge--master mono">{branchName}</span>
            <span className="banner-sub">Branche unique (sans rail dev → validation → master)</span>
          </div>
          {repo?.dirty_files.length ? (
            <span className="badge badge--val">{repo.dirty_files.length} fichier(s) modifié(s)</span>
          ) : (
            <span className="badge badge--neutral">Working tree propre</span>
          )}
        </div>
        <div className="commit-box">
          <h3 className="drawer-section">Dernier commit</h3>
          {commits.length === 0 ? (
            <p className="banner-sub">Aucun commit relevé.</p>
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
        <div className="flex flex-col gap-3">
          <h3 className="drawer-section">Commandes autosync.bat & diagnostic</h3>
          <CommandBlock command={AUTOSYNC_COMMAND} label="commande autosync.bat" />
          {diagnostics.map((cmd, idx) => (
            <CommandBlock key={cmd} command={cmd} label={`commande diagnostic ${idx + 1}`} />
          ))}
        </div>
      </section>
    );
  }

  const valHead = repo?.branches.validation?.head;
  const masterHead = repo?.branches.master?.head;

  return (
    <section aria-label="Comparaison des branches">
      <div className="card mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="banner-sub">
          <strong className="text-[var(--badge-val-text)]">Recette (validation) :</strong>{' '}
          <span className="mono">{valHead?.short_hash ?? '—'}</span>
        </p>
        <p className="banner-sub">
          <strong className="text-[var(--badge-master-text)]">Déployé (master) :</strong>{' '}
          <span className="mono">{masterHead?.short_hash ?? '—'}</span> · Tag{' '}
          <span className="mono">{repo?.latest_tag ?? 'aucun'}</span>
        </p>
      </div>

      <div className="branch-tabs-mobile">
        <Tabs
          label="Sélectionner une branche"
          tabs={project.branches.map((branch) => ({ id: branch, label: branch }))}
          activeId={activeTab}
          onChange={setActiveTab}
          idPrefix={prefix}
        />
      </div>

      <div className="branch-columns">
        {project.branches.map((branch) => (
          <BranchColumn
            key={branch}
            branch={branch}
            snapshot={repo?.branches[branch]}
            project={project}
            repo={repo}
            now={now}
            panelId={`${prefix}-panel-${branch}`}
            hiddenOnMobile={activeTab !== branch}
          />
        ))}
      </div>
    </section>
  );
}
