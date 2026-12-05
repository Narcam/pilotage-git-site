import { useRef, type KeyboardEvent } from 'react';

interface TabsProps {
  label: string;
  tabs: { id: string; label: string }[];
  activeId: string;
  onChange: (id: string) => void;
  idPrefix: string;
}

/** Onglets WAI-ARIA : `role="tab"` + `aria-selected` (jamais aria-pressed), flèches ←/→. */
export function Tabs({ label, tabs, activeId, onChange, idPrefix }: TabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (delta === 0) return;
    event.preventDefault();
    const next = tabs[(index + delta + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.id);
    refs.current[next.id]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="filter-group">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(node) => {
            refs.current[tab.id] = node;
          }}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab.id}`}
          aria-selected={tab.id === activeId}
          aria-controls={`${idPrefix}-panel-${tab.id}`}
          tabIndex={tab.id === activeId ? 0 : -1}
          className="filter-btn"
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
