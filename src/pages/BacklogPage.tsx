import { useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AsyncView } from '../components/features/AsyncView';
import { BacklogFilters } from '../components/features/BacklogFilters';
import { KanbanColumn } from '../components/features/KanbanColumn';
import { PageHeader } from '../components/ui/PageHeader';
import { Tabs } from '../components/ui/Tabs';
import { useUi } from '../hooks/useUi';
import { useWorkspace } from '../hooks/useWorkspace';
import type { TicketStatus } from '../lib/schemas';
import {
  GENERAL_PROJECT_ID,
  TICKET_STATUSES,
  createTicket,
  filterTickets,
  updateTicketInList,
  type TicketFilters,
} from '../lib/tickets';
import type { WorkspaceData } from '../types';

function BacklogContent({ data }: { data: WorkspaceData }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const ui = useUi();
  const { now, saveTickets } = useWorkspace();
  const initialProject = searchParams.get('project') || 'all';

  const [filters, setFilters] = useState<TicketFilters>({
    projectId: initialProject,
    category: 'all',
    type: 'all',
    priority: 'all',
    showArchived: false,
  });
  const [activeTab, setActiveTab] = useState<TicketStatus>('a_faire');
  const [addingStatus, setAddingStatus] = useState<TicketStatus | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const prefix = useId();

  const allProjects = data.projectsFile.projects;
  const activeProjects = allProjects.filter((project) => !project.archived);
  const filtered = filterTickets(data.ticketsFile.tickets, filters, allProjects);
  const defaultProjectId =
    filters.projectId !== 'all'
      ? filters.projectId
      : filters.category === 'general'
        ? GENERAL_PROJECT_ID
        : (activeProjects[0]?.id ?? GENERAL_PROJECT_ID);

  const handleFilterChange = (next: TicketFilters) => {
    setFilters(next);
    if (next.projectId !== 'all') setSearchParams({ project: next.projectId }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  const handleMove = async (ticketId: string, nextStatus: TicketStatus) => {
    setMutationError(null);
    const updated = updateTicketInList(data.ticketsFile.tickets, ticketId, { status: nextStatus }, now.toISOString());
    const result = await saveTickets(updated);
    if (!result.ok) setMutationError(result.message);
  };

  const handleQuickAdd = async (status: TicketStatus, title: string, projectId: string): Promise<boolean> => {
    setMutationError(null);
    const ticket = createTicket({ project_id: projectId, title, status }, data.ticketsFile.tickets, now.toISOString());
    const result = await saveTickets([...data.ticketsFile.tickets, ticket]);
    if (!result.ok) {
      setMutationError(result.message);
      return false;
    }
    return true;
  };

  return (
    <>
      <BacklogFilters filters={filters} projects={activeProjects} onChange={handleFilterChange} />
      {mutationError && (
        <p className="field-error mb-3" role="alert">
          {mutationError}
        </p>
      )}

      <div className="kanban-tabs-mobile">
        <Tabs
          label="Colonnes du Backlog"
          tabs={TICKET_STATUSES.map((col) => ({
            id: col.id,
            label: `${col.label} (${filtered.filter((t) => t.status === col.id).length})`,
          }))}
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as TicketStatus)}
          idPrefix={prefix}
        />
      </div>

      <div className="kanban-board">
        {TICKET_STATUSES.map((col) => (
          <KanbanColumn
            key={col.id}
            status={col.id}
            label={col.label}
            panelId={`${prefix}-panel-${col.id}`}
            hiddenOnMobile={activeTab !== col.id}
            tickets={filtered.filter((ticket) => ticket.status === col.id)}
            projects={activeProjects}
            allProjects={allProjects}
            defaultProjectId={defaultProjectId}
            isAdding={addingStatus === col.id}
            onStartAdd={() => setAddingStatus(col.id)}
            onCancelAdd={() => setAddingStatus(null)}
            onOpen={(ticketId) => ui.open({ type: 'ticket', ticketId })}
            onMove={handleMove}
            onQuickAdd={handleQuickAdd}
          />
        ))}
      </div>

      <button
        type="button"
        className="btn btn-primary mobile-only fab-ticket"
        aria-label="Ajouter un ticket"
        onClick={() => setAddingStatus(activeTab)}
      >
        + Ticket
      </button>
    </>
  );
}

/** Écran 3 — Backlog / Kanban (`/#/backlog`) : 4 colonnes, filtres, projet virtuel Général et Side-Peek. */
export function BacklogPage() {
  return (
    <div>
      <PageHeader title="Backlog" subtitle="Kanban des tickets (À faire, En cours, En validation, Terminé)." />
      <AsyncView>{(data) => <BacklogContent data={data} />}</AsyncView>
    </div>
  );
}
