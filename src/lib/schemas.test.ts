import { describe, expect, it } from 'vitest';
import { createInitialFixtureState } from './fixtureData';
import { EnvSchema, GitSnapshotSchema, ProjectSchema, ProjectsFileSchema } from './schemas';

const baseProject = {
  id: 'demo',
  name: 'Demo',
  type: 'mono-branche',
  local_path: 'D:\\Demo',
  branches: ['master'],
};

describe('schémas Zod', () => {
  it('applique data_path = null et archived = false par défaut', () => {
    const project = ProjectSchema.parse(baseProject);
    expect(project.data_path).toBeNull();
    expect(project.archived).toBe(false);
    expect(project.url_validation).toBeNull();
  });

  it('accepte et conserve un data_path renseigné, refuse une chaîne vide', () => {
    expect(ProjectSchema.parse({ ...baseProject, data_path: 'H:\\Données' }).data_path).toBe('H:\\Données');
    expect(ProjectSchema.safeParse({ ...baseProject, data_path: '   ' }).success).toBe(false);
  });

  it('rejette un type de projet ou une version de schéma inconnus', () => {
    expect(ProjectSchema.safeParse({ ...baseProject, type: 'autre' }).success).toBe(false);
    expect(ProjectsFileSchema.safeParse({ schema_version: 2, projects: [] }).success).toBe(false);
  });

  it('valide le scénario Fixture (8 dépôts, snapshot compris)', () => {
    const state = createInitialFixtureState();
    expect(state.projectsFile.projects).toHaveLength(8);
    expect(state.projectsFile.projects.filter((p) => p.data_path !== null)).toHaveLength(3);
    expect(GitSnapshotSchema.safeParse(state.snapshot).success).toBe(true);
  });

  it('valide l environnement avec champs optionnels', () => {
    expect(EnvSchema.safeParse({}).success).toBe(true);
    expect(EnvSchema.safeParse({ VITE_FIXTURE_MODE: 'oui' }).success).toBe(false);
  });
});
