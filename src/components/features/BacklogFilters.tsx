import type { Project, TicketPriority, TicketType } from '../../lib/schemas';
import {
  GENERAL_PROJECT_ID,
  GENERAL_PROJECT_LABEL,
  TICKET_PRIORITY_LABELS,
  TICKET_TYPE_LABELS,
  type TicketCategoryFilter,
  type TicketFilters,
} from '../../lib/tickets';

interface BacklogFiltersProps {
  filters: TicketFilters;
  projects: readonly Project[];
  onChange: (next: TicketFilters) => void;
}

/** Barre de filtres du Backlog : catégorie, projet (dont Général), type, priorité et archivés. */
export function BacklogFilters({ filters, projects, onChange }: BacklogFiltersProps) {
  return (
    <div className="backlog-filters" role="region" aria-label="Filtres du backlog">
      <div className="field">
        <label htmlFor="filter-category">Catégorie</label>
        <select
          id="filter-category"
          className="select"
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value as TicketCategoryFilter })}
        >
          <option value="all">Tous</option>
          <option value="general">Général</option>
          <option value="apps">Apps (3 branches)</option>
          <option value="mono">Mono-branche</option>
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-project">Projet</label>
        <select
          id="filter-project"
          className="select"
          value={filters.projectId}
          onChange={(e) => onChange({ ...filters, projectId: e.target.value })}
        >
          <option value="all">Tous les projets</option>
          <option value={GENERAL_PROJECT_ID}>{GENERAL_PROJECT_LABEL}</option>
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
