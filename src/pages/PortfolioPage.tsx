import { useState } from 'react';
import { AsyncView } from '../components/features/AsyncView';
import { AutosyncBanner } from '../components/features/AutosyncBanner';
import { FilterBar } from '../components/features/FilterBar';
import { RepoCard } from '../components/features/RepoCard';
import { CopyButton } from '../components/ui/CopyButton';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/StateViews';
import { useUi } from '../hooks/useUi';
import { useWorkspace } from '../hooks/useWorkspace';
import { AUTOSYNC_COMMAND } from '../lib/commands';
import { buildRepoViews, countByFilter, filterRepoViews } from '../lib/portfolio';
import type { RepoFilter, WorkspaceData } from '../types';

function PortfolioContent({ data }: { data: WorkspaceData }) {
  const [filter, setFilter] = useState<RepoFilter>('all');
  const [showArchived, setShowArchived] = useState(false);
  const views = buildRepoViews(data.projectsFile.projects, data.snapshot, showArchived);
  const visible = filterRepoViews(views, filter);
  const alerts = data.snapshot?.autosync.alerts ?? [];
  const recentLines = data.snapshot?.autosync.recent_lines ?? [];

  return (
    <>
      {alerts.map((alert) => {
        const repoProject = data.projectsFile.projects.find((p) => p.name === alert.repo);
        return (
          <AutosyncBanner
            key={`${alert.repo}-${alert.timestamp}`}
            alert={alert}
            recentLines={recentLines}
            localPath={repoProject?.local_path}
          />
        );
      })}
      <FilterBar
        value={filter}
        counts={countByFilter(views)}
        showArchived={showArchived}
        onChange={setFilter}
        onToggleArchived={setShowArchived}
      />
      {visible.length === 0 ? (
        <EmptyState
          title="Aucun dépôt pour ce filtre"
          text="Aucun dépôt ne correspond au filtre sélectionné."
          actionLabel="Afficher tous les dépôts"
          onAction={() => setFilter('all')}
        />
      ) : (
        <div className="repo-grid">
          {visible.map((view) => (
            <RepoCard key={view.project.id} view={view} />
          ))}
        </div>
      )}
    </>
  );
}

/** Écran Portefeuille (`/#/`) : radar des dépôts, bandeau autosync prioritaire, filtres. */
export function PortfolioPage() {
  const ui = useUi();
  const { reloadFromDrive, isRefreshing, lastRefreshedAt, refreshError } = useWorkspace();

  return (
    <div>
      <PageHeader
        title="Portefeuille"
        subtitle="Radar des dépôts suivis — lecture seule, relevé local Git."
        actions={
          <div className="filter-group">
            <CopyButton value={AUTOSYNC_COMMAND} label="Copier autosync.bat" />
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRefreshing}
              onClick={() => void reloadFromDrive()}
            >
              {isRefreshing ? 'Actualisation…' : 'Rafraîchir Drive'}
            </button>
            <span className="banner-sub mono" role="status" aria-live="polite">
              {lastRefreshedAt ? `À jour · ${lastRefreshedAt}` : ''}
            </span>
          </div>
        }
      />
      {refreshError && (
        <div className="banner banner--alert" role="alert">
          <div>
            <p className="banner-title">Échec de l’actualisation Drive</p>
            <p className="banner-sub">{refreshError}</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => ui.open({ type: 'settings' })}>
            Ouvrir Paramètres
          </button>
        </div>
      )}
      <AsyncView>{(data) => <PortfolioContent data={data} />}</AsyncView>
    </div>
  );
}
