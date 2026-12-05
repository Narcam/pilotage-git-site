import type { AutosyncAlert, GitSnapshot, Project, RepositorySnapshot } from './schemas';
import type { RepoFilter } from '../types';

export interface RepoView {
  project: Project;
  repo: RepositorySnapshot | undefined;
  alert: AutosyncAlert | undefined;
  isApp: boolean;
}

/** Associe chaque projet (actifs par défaut, ou incluant archivés) à son relevé Git et à son alerte autosync. */
export function buildRepoViews(
  projects: readonly Project[],
  snapshot: GitSnapshot | null,
  includeArchived = false,
): RepoView[] {
  return projects
    .filter((project) => includeArchived || !project.archived)
    .map((project) => ({
      project,
      repo: snapshot?.repositories.find((repo) => repo.project_id === project.id),
      alert: snapshot?.autosync.alerts.find((alert) => alert.repo === project.name),
      isApp: project.type === 'app-3-branches',
    }));
}

export function filterRepoViews(views: readonly RepoView[], filter: RepoFilter): RepoView[] {
  switch (filter) {
    case 'alerts':
      return views.filter((view) => view.alert !== undefined || Boolean(view.repo?.error));
    case 'apps':
      return views.filter((view) => view.isApp);
    case 'mono':
      return views.filter((view) => !view.isApp);
    default:
      return [...views];
  }
}

export function countByFilter(views: readonly RepoView[]): Record<RepoFilter, number> {
  return {
    all: views.length,
    alerts: filterRepoViews(views, 'alerts').length,
    apps: filterRepoViews(views, 'apps').length,
    mono: filterRepoViews(views, 'mono').length,
  };
}
