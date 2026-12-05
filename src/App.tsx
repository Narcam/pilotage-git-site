import { Suspense, lazy } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/features/AppShell';
import { UiProvider } from './components/features/UiProvider';
import { WorkspaceProvider } from './components/features/WorkspaceProvider';
import { Skeleton } from './components/ui/StateViews';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortfolioPage } from './pages/PortfolioPage';

const ProjectPage = lazy(() => import('./pages/ProjectPage').then((m) => ({ default: m.ProjectPage })));
const BacklogPage = lazy(() => import('./pages/BacklogPage').then((m) => ({ default: m.BacklogPage })));
const JournalPage = lazy(() => import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })));

export function App() {
  return (
    <HashRouter>
      <WorkspaceProvider>
        <UiProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<PortfolioPage />} />
              <Route
                path="projet/:id"
                element={
                  <Suspense fallback={<Skeleton />}>
                    <ProjectPage />
                  </Suspense>
                }
              />
              <Route
                path="backlog"
                element={
                  <Suspense fallback={<Skeleton />}>
                    <BacklogPage />
                  </Suspense>
                }
              />
              <Route
                path="journal"
                element={
                  <Suspense fallback={<Skeleton />}>
                    <JournalPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </UiProvider>
      </WorkspaceProvider>
    </HashRouter>
  );
}
