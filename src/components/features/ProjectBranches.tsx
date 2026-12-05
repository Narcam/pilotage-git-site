import { useId, useState } from 'react';
import { formatAge } from '../../lib/freshness';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { ExpandableText } from '../ui/ExpandableText';
import { Tabs } from '../ui/Tabs';
import { BranchColumn } from './BranchColumn';
import { ProjectScenarios } from './ProjectScenarios';

interface ProjectBranchesProps {
  project: Project;
  repo: RepositorySnapshot | undefined;
  now: Date;
}

/** Comparaison des branches : 3 colonnes + scénarios PowerShell pour apps, vue dédiée pour mono-branche. */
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

    return (
      <>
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
          <div className="commit-box mb-0">
            <h3 className="drawer-section">Dernier commit</h3>
            {commits.length === 0 ? (
              <p className="banner-sub">Aucun commit relevé.</p>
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
        </section>
        <ProjectScenarios project={project} repo={repo} />
      </>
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
          <span className="mono" title={repo?.latest_tag ?? undefined}>
            {repo?.latest_tag ?? 'aucun'}
          </span>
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
            repo={repo}
            now={now}
            panelId={`${prefix}-panel-${branch}`}
            hiddenOnMobile={activeTab !== branch}
          />
        ))}
      </div>

      <ProjectScenarios project={project} repo={repo} />
    </section>
  );
}
