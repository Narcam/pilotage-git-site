import type { ZodType } from 'zod';
import type { DataSource, DriveMetaPair, FixtureScenario, WorkspaceData } from '../types';
import { type WritableDataFileName } from './driveClient';
import { createFixtureDriveClient, fixtureFileId } from './fixtureDrive';
import { FIXTURE_REFERENCE_ISO } from './fixtureData';
import { loadFixtureWorkspace } from './fixtureStore';
import { GatesFileSchema, ProjectsFileSchema, TicketsFileSchema } from './schemas';

/** Source de données Mode Fixture : scénario figé au 28/11/2026 18 h 15, écritures via le preflight réel. */
export function createFixtureSource(options: { stale: boolean; scenario: FixtureScenario }): DataSource {
  const client = createFixtureDriveClient();

  async function writeFixtureFile<T>(
    fileName: WritableDataFileName,
    payload: T,
    schema: ZodType<T>,
    expected: DriveMetaPair,
  ): Promise<DriveMetaPair> {
    const meta = await client.writeJsonFile(fixtureFileId(fileName), fileName, payload, schema, expected);
    return { headRevisionId: meta.headRevisionId, md5Checksum: meta.md5Checksum };
  }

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
        ticketsMeta: {
          headRevisionId: state.revisions['tickets.json'],
          md5Checksum: state.md5Checksums['tickets.json'],
        },
        gatesMeta: {
          headRevisionId: state.revisions['gates.json'],
          md5Checksum: state.md5Checksums['gates.json'],
        },
      };
    },
    saveProjects: (file, expected) => writeFixtureFile('projects.json', file, ProjectsFileSchema, expected),
    saveTickets: (file, expected) => writeFixtureFile('tickets.json', file, TicketsFileSchema, expected),
    saveGates: (file, expected) => writeFixtureFile('gates.json', file, GatesFileSchema, expected),
  };
}
