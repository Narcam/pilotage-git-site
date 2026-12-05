import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { AddProjectDialog } from './AddProjectDialog';
import { BranchDrawer } from './BranchDrawer';
import { CommandPalette } from './CommandPalette';
import { ConflictBanner } from './ConflictBanner';
import { InspectDialog } from './InspectDialog';
import { BottomNav, Sidebar } from './Navigation';
import { SettingsDialog } from './SettingsDialog';
import { Topbar } from './Topbar';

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

  return (
    <div className="app-shell">
      <Sidebar />
      <Topbar />
      <main className="main-content">
        {conflict && active?.type !== 'add-project' && <ConflictBanner />}
        <Outlet />
      </main>
      <BottomNav />
      <CommandPalette />
      <AddProjectDialog />
      <BranchDrawer />
      <InspectDialog />
      <SettingsDialog />
    </div>
  );
}
