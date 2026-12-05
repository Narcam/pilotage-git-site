import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/features/AppShell';
import { UiProvider } from './components/features/UiProvider';
import { WorkspaceProvider } from './components/features/WorkspaceProvider';
import { BacklogPage } from './pages/BacklogPage';
import { JournalPage } from './pages/JournalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProjectPage } from './pages/ProjectPage';

export function App() {
  return (
    <HashRouter>
      <WorkspaceProvider>
        <UiProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<PortfolioPage />} />
              <Route path="projet/:id" element={<ProjectPage />} />
              <Route path="backlog" element={<BacklogPage />} />
              <Route path="journal" element={<JournalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </UiProvider>
      </WorkspaceProvider>
    </HashRouter>
  );
}
