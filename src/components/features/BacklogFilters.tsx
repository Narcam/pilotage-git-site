import type { Project, TicketPriority, TicketType } from '../../lib/schemas';
import { TICKET_PRIORITY_LABELS, TICKET_TYPE_LABELS, type TicketFilters } from '../../lib/tickets';

interface BacklogFiltersProps {
  filters: TicketFilters;
  projects: readonly Project[];
  onChange: (next: TicketFilters) => void;
}

/** Barre de filtres du Backlog : projet, type, priorité et affichage des tickets archivés. */
export function BacklogFilters({ filters, projects, onChange }: BacklogFiltersProps) {
  return (
    <div className="backlog-filters" role="region" aria-label="Filtres du backlog">
      <div className="field">
        <label htmlFor="filter-project">Projet</label>
        <select
          id="filter-project"
          className="select"
          value={filters.projectId}
          onChange={(e) => onChange({ ...filters, projectId: e.target.value })}
        >
          <option value="all">Tous les projets</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-type">Type</label>
        <select
          id="filter-type"
          className="select"
          value={filters.type}
          onChange={(e) => onChange({ ...filters, type: e.target.value as TicketType | 'all' })}
        >
          <option value="all">Tous les types</option>
          {(Object.keys(TICKET_TYPE_LABELS) as TicketType[]).map((type) => (
            <option key={type} value={type}>
              {TICKET_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-priority">Priorité</label>
        <select
          id="filter-priority"
          className="select"
          value={filters.priority}
          onChange={(e) => onChange({ ...filters, priority: e.target.value as TicketPriority | 'all' })}
        >
          <option value="all">Toutes les priorités</option>
          {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((priority) => (
            <option key={priority} value={priority}>
              {TICKET_PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
      </div>

      <label className="backlog-archive-toggle">
        <input
          type="checkbox"
          checked={filters.showArchived}
          onChange={(e) => onChange({ ...filters, showArchived: e.target.checked })}
        />
        <span>Afficher les archivés</span>
      </label>
    </div>
  );
}
