import { NavLink } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { Icon } from '../ui/Icon';
import { NAV_ITEMS } from './navItems';

/** Sidebar 48 px (desktop / tablette) du « L inversé ». */
export function Sidebar() {
  const ui = useUi();
  return (
    <aside className="sidebar">
      <div className="sidebar-brand" aria-hidden="true">
        <Icon name="branch" size={18} />
      </div>
      <nav className="sidebar-nav" aria-label="Navigation principale">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end className="nav-icon-btn" aria-label={item.label} title={item.label}>
            <Icon name={item.icon} />
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <button
        type="button"
        className="nav-icon-btn"
        aria-label="Paramètres"
        title="Paramètres"
        onClick={() => ui.open({ type: 'settings' })}
      >
        <Icon name="gear" />
      </button>
    </aside>
  );
}

/** Barre basse mobile : 4 onglets (Portefeuille, Backlog, Journal, Paramètres). */
export function BottomNav() {
  const ui = useUi();
  return (
    <nav className="bottom-nav" aria-label="Navigation mobile">
      {NAV_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} end className="nav-mobile-link">
          <Icon name={item.icon} />
          {item.label}
        </NavLink>
      ))}
      <button type="button" className="nav-mobile-link" onClick={() => ui.open({ type: 'settings' })}>
        <Icon name="gear" />
        Paramètres
      </button>
    </nav>
  );
}
