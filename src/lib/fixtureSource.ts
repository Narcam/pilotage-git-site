import type { DataSource, DriveMetaPair, FixtureScenario, WorkspaceData } from '../types';
import { createFixtureDriveClient, fixtureFileId } from './fixtureDrive';
import { FIXTURE_REFERENCE_ISO } from './fixtureData';
import { loadFixtureWorkspace } from './fixtureStore';
import { ProjectsFileSchema } from './schemas';

/** Source de données Mode Fixture : scénario figé au 28/11/2026 18 h 15, écritures via le preflight réel. */
export function createFixtureSource(options: { stale: boolean; scenario: FixtureScenario }): DataSource {
  const client = createFixtureDriveClient();

  return {
    kind: 'fixture',
    now: () => new Date(FIXTURE_REFERENCE_ISO),
    async load(loadOptions) {
      if (options.scenario === 'loading') return new Promise<WorkspaceData>(() => undefined);
      if (options.scenario === 'error' && !loadOptions?.retry) {
        throw new Error('Simulation Fixture : lecture du dossier Données impossible.');
      }
      const state = loadFixtureWorkspace({ stale: options.stale });
      const projectsFile =
        options.scenario === 'empty' ? { ...state.projectsFile, projects: [] } : state.projectsFile;
      return {
        projectsFile,
        ticketsFile: state.ticketsFile,
        gatesFile: state.gatesFile,
        snapshot: state.snapshot,
        projectsMeta: {
          headRevisionId: state.revisions['projects.json'],
          md5Checksum: state.md5Checksums['projects.json'],
        },
      };
    },
    async saveProjects(file, expected): Promise<DriveMetaPair> {
      const meta = await client.writeJsonFile(
        fixtureFileId('projects.json'),
        'projects.json',
        file,
        ProjectsFileSchema,
        expected,
      );
      return { headRevisionId: meta.headRevisionId, md5Checksum: meta.md5Checksum };
    },
  };
}
