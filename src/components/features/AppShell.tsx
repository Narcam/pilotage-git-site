import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { AddProjectDialog } from './AddProjectDialog';
import { BranchDrawer } from './BranchDrawer';
import { CommandPalette } from './CommandPalette';
import { ConflictBanner } from './ConflictBanner';
import { GateFormDialog } from './GateFormDialog';
import { InspectDialog } from './InspectDialog';
import { BottomNav, Sidebar } from './Navigation';
import { SettingsDialog } from './SettingsDialog';
import { TicketDrawer } from './TicketDrawer';
import { Topbar } from './Topbar';

const DIALOGS_WITH_INLINE_CONFLICT = new Set(['add-project', 'ticket', 'add-gate']);

/** Coque SPA « L inversé » : sidebar 48 px, header 52 px, barre basse mobile, dialogues globaux. */
export function AppShell() {
  const ui = useUi();
  const { conflict } = useWorkspace();
  const { active, open, close } = ui;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (active?.type === 'palette') close();
        else open({ type: 'palette' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, open, close]);

  const hideGlobalConflict = active !== null && DIALOGS_WITH_INLINE_CONFLICT.has(active.type);

  return (
    <div className="app-shell">
      <Sidebar />
      <Topbar />
      <main className="main-content">
        {conflict && !hideGlobalConflict && <ConflictBanner />}
        <Outlet />
      </main>
      <BottomNav />
      <CommandPalette />
      <AddProjectDialog />
      <BranchDrawer />
      <TicketDrawer />
      <GateFormDialog />
      <InspectDialog />
      <SettingsDialog />
    </div>
  );
}
