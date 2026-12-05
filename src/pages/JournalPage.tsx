import { useState } from 'react';
import { AsyncView } from '../components/features/AsyncView';
import { JournalEntryCard } from '../components/features/JournalEntryCard';
import { JournalFilters } from '../components/features/JournalFilters';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/StateViews';
import { useUi } from '../hooks/useUi';
import { useWorkspace } from '../hooks/useWorkspace';
import { filterJournalGates, type JournalFiltersState } from '../lib/gates';
import type { WorkspaceData } from '../types';

const INITIAL_FILTERS: JournalFiltersState = {
  verdict: 'all',
  projectId: 'all',
  showArchived: false,
};

function JournalContent({ data }: { data: WorkspaceData }) {
  const ui = useUi();
  const { now } = useWorkspace();
  const [filters, setFilters] = useState<JournalFiltersState>(INITIAL_FILTERS);
  const projects = data.projectsFile.projects;
  const visible = filterJournalGates(data.gatesFile.gates, filters);

  const projectName = (id: string) => projects.find((item) => item.id === id)?.name ?? id;

  return (
    <div className="timeline-wrap">
      <JournalFilters filters={filters} projects={projects} count={visible.length} onChange={setFilters} />

      {data.gatesFile.gates.length === 0 ? (
        <EmptyState
          title="Aucun passage consigné"
          text="Consignez votre premier passage dev → validation → master pour alimenter le journal."
          actionLabel="Consigner un passage"
          onAction={() => ui.open({ type: 'add-gate' })}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Aucun passage pour ces filtres"
          text="Aucun passage ne correspond aux critères sélectionnés."
          actionLabel="Réinitialiser les filtres"
          onAction={() => setFilters(INITIAL_FILTERS)}
        />
      ) : (
        <div className="timeline-list">
          {visible.map((gate) => (
            <JournalEntryCard key={gate.id} gate={gate} projectName={projectName(gate.project_id)} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Écran 4 — Journal des passages (`/#/journal`) : timeline chronologique, filtres et consignation. */
export function JournalPage() {
  const ui = useUi();

  return (
    <div>
      <PageHeader
        title="Journal des passages"
        subtitle="Historique chronologique des portes dev → validation → master."
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => ui.open({ type: 'add-gate' })}>
            Consigner un passage
          </button>
        }
      />
      <AsyncView>{(data) => <JournalContent data={data} />}</AsyncView>
    </div>
  );
}
