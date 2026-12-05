import { describe, expect, it } from 'vitest';
import { FIXTURE_PROJECTS_FILE, buildFixtureSnapshot } from './fixtureData';
import { buildRepoViews, countByFilter, filterRepoViews } from './portfolio';

const views = buildRepoViews(FIXTURE_PROJECTS_FILE.projects, buildFixtureSnapshot());

describe('portfolio', () => {
  it('couvre les 8 dépôts avec 3 apps et 5 mono-branche', () => {
    expect(views).toHaveLength(8);
    expect(countByFilter(views)).toEqual({ all: 8, alerts: 1, apps: 3, mono: 5 });
  });

  it('rattache l alerte autosync à ChasseBrumeProjets uniquement', () => {
    const alerts = filterRepoViews(views, 'alerts');
    expect(alerts.map((view) => view.project.name)).toEqual(['ChasseBrumeProjets']);
    expect(alerts[0]?.alert?.level).toBe('CONFLIT');
  });

  it('ignore les projets archivés par défaut mais les inclut si demandé', () => {
    const archived = FIXTURE_PROJECTS_FILE.projects.map((p) => ({ ...p, archived: true }));
    expect(buildRepoViews(archived, null)).toEqual([]);
    expect(buildRepoViews(archived, null, true)).toHaveLength(8);
    expect(buildRepoViews(FIXTURE_PROJECTS_FILE.projects, null)[0]?.repo).toBeUndefined();
  });
});
