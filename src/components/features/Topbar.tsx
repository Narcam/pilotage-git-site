import { useLocation } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { Icon } from '../ui/Icon';
import { SnapshotIndicators } from './SnapshotIndicators';

function crumbFor(pathname: string): string {
  if (pathname.startsWith('/projet/')) return 'Fiche projet';
  if (pathname === '/backlog') return 'Backlog';
  if (pathname === '/journal') return 'Journal des passages';
  return 'Portefeuille';
}

/** Header 52 px : fil d'Ariane, palette Ctrl+K, état du relevé Git et action « + Projet ». */
export function Topbar() {
  const ui = useUi();
  const { pathname } = useLocation();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <nav className="breadcrumb" aria-label="Fil d'Ariane">
          <span className="breadcrumb-muted hide-mobile">Pilotage Git</span>
          <span className="breadcrumb-muted hide-mobile" aria-hidden="true">
            /
          </span>
          <span>{crumbFor(pathname)}</span>
        </nav>
      </div>
      <div className="topbar-actions">
        <button
          type="button"
          className="cmdk-trigger"
          aria-label="Ouvrir la palette de commandes (Ctrl+K)"
          onClick={() => ui.open({ type: 'palette' })}
        >
          <Icon name="search" size={16} />
          <span className="hide-mobile">Rechercher…</span>
          <kbd className="kbd hide-mobile">Ctrl K</kbd>
        </button>
        <SnapshotIndicators />
        <button type="button" className="btn btn-primary" onClick={() => ui.open({ type: 'add-project' })}>
          + Projet
        </button>
      </div>
    </header>
  );
}
