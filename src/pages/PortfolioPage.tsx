import { useState } from 'react';
import { AsyncView } from '../components/features/AsyncView';
import { AutosyncBanner } from '../components/features/AutosyncBanner';
import { FilterBar } from '../components/features/FilterBar';
import { RepoCard } from '../components/features/RepoCard';
import { CopyButton } from '../components/ui/CopyButton';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/StateViews';
import { useWorkspace } from '../hooks/useWorkspace';
import { AUTOSYNC_COMMAND } from '../lib/commands';
import { buildRepoViews, countByFilter, filterRepoViews } from '../lib/portfolio';
import type { RepoFilter, WorkspaceData } from '../types';

function PortfolioContent({ data }: { data: WorkspaceData }) {
  const [filter, setFilter] = useState<RepoFilter>('all');
  const views = buildRepoViews(data.projectsFile.projects, data.snapshot);
  const visible = filterRepoViews(views, filter);
  const alerts = data.snapshot?.autosync.alerts ?? [];

  return (
    <>
      {alerts.map((alert) => (
        <AutosyncBanner key={`${alert.repo}-${alert.timestamp}`} alert={alert} />
      ))}
      <FilterBar value={filter} counts={countByFilter(views)} onChange={setFilter} />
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
  const { reloadFromDrive } = useWorkspace();

  return (
    <div>
      <PageHeader
        title="Portefeuille"
        subtitle="Radar des dépôts suivis — lecture seule, relevé local Git."
        actions={
          <div className="filter-group">
            <CopyButton
              value={AUTOSYNC_COMMAND}
              label="Copier autosync.bat"
              ariaLabel="Copier la commande autosync.bat"
            />
            <button type="button" className="btn btn-sm" onClick={reloadFromDrive}>
              Rafraîchir Drive
            </button>
          </div>
        }
      />
      <AsyncView>{(data) => <PortfolioContent data={data} />}</AsyncView>
    </div>
  );
}
