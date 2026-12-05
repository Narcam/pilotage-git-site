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
  onChange: (filter: RepoFilter) => void;
}

export function FilterBar({ value, counts, onChange }: FilterBarProps) {
  return (
    <div className="filter-group mb-4" role="group" aria-label="Filtrer les dépôts">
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
  );
}
