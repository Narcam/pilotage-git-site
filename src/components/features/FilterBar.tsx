import type { RepoFilter } from '../../types';

const FILTERS: { id: RepoFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'alerts', label: 'Alertes' },
  { id: 'apps', label: 'Apps' },
  { id: 'mono', label: 'Mono-branche' },
];

interface FilterBarProps {
  value: RepoFilter;
  counts: Record<RepoFilter, number>;
  showArchived: boolean;
  onChange: (filter: RepoFilter) => void;
  onToggleArchived: (checked: boolean) => void;
}

export function FilterBar({ value, counts, showArchived, onChange, onToggleArchived }: FilterBarProps) {
  return (
    <div className="toolbar-row">
      <div className="filter-group" role="group" aria-label="Filtrer les dépôts">
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className="filter-btn"
            aria-pressed={value === filter.id}
            onClick={() => onChange(filter.id)}
          >
            {filter.label} <span className="mono">{counts[filter.id]}</span>
          </button>
        ))}
      </div>
      <label className="backlog-archive-toggle">
        <input
          type="checkbox"
          checked={showArchived}
          onChange={(e) => onToggleArchived(e.target.checked)}
        />
        <span>Afficher les archivés</span>
      </label>
    </div>
  );
}
