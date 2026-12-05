import type { JournalFiltersState, JournalVerdictFilter } from '../../lib/gates';
import type { Project } from '../../lib/schemas';

interface JournalFiltersProps {
  filters: JournalFiltersState;
  projects: readonly Project[];
  count: number;
  onChange: (next: JournalFiltersState) => void;
}

/** Barre de filtres du Journal des passages : verdict, projet, archivés et compteur dynamique exact. */
export function JournalFilters({ filters, projects, count, onChange }: JournalFiltersProps) {
  return (
    <div className="journal-filters" role="region" aria-label="Filtres du journal des passages">
      <div className="field">
        <label htmlFor="journal-filter-verdict">Verdict</label>
        <select
          id="journal-filter-verdict"
          className="select"
          value={filters.verdict}
          onChange={(e) => onChange({ ...filters, verdict: e.target.value as JournalVerdictFilter })}
        >
          <option value="all">Tous</option>
          <option value="GO">GO</option>
          <option value="NO-GO">NO-GO</option>
          <option value="pending_recette">En attente de recette</option>
        </select>
      </div>

      <div className="field">
        <label htmlFor="journal-filter-project">Projet</label>
        <select
          id="journal-filter-project"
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

      <label className="backlog-archive-toggle">
        <input
          type="checkbox"
          checked={filters.showArchived}
          onChange={(e) => onChange({ ...filters, showArchived: e.target.checked })}
        />
        <span>Afficher les archivés</span>
      </label>

      <span className="badge badge--neutral mono" role="status" aria-live="polite">
        {count} {count <= 1 ? 'passage' : 'passages'}
      </span>
    </div>
  );
}
