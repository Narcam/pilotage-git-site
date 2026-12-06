import type { ZodType } from 'zod';
import type { DataSource, DriveMetaPair, WorkspaceData } from '../types';
import type { DriveAuth } from './driveAuth';
import { DriveAuthError, DriveClient, type DriveFileMeta, type WritableDataFileName } from './driveClient';
import { formatDrive404Message } from './driveFolderId';
import {
  GatesFileSchema,
  GitSnapshotSchema,
  ProjectsFileSchema,
  TicketsFileSchema,
  type GatesFile,
  type TicketsFile,
} from './schemas';

export const DRIVE_FOLDER_STORAGE_KEY = 'pilotage_git_drive_folder_id';

export class DriveSetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveSetupError';
  }
}

const EMPTY_META: DriveMetaPair = { headRevisionId: null, md5Checksum: null };

const pairOf = (meta?: DriveFileMeta): DriveMetaPair =>
  meta ? { headRevisionId: meta.headRevisionId, md5Checksum: meta.md5Checksum } : EMPTY_META;

function wrapDriveError(error: unknown, fileName?: string): never {
  if (error instanceof Error && error.message.includes('HTTP 404')) {
    throw new DriveSetupError(formatDrive404Message(fileName));
  }
  throw error;
}

/** Source de données réelle : Google Drive v3 (dossier `Données/`), écriture limitée aux 3 JSON métier. */
export function createDriveSource(auth: DriveAuth, getFolderId: () => string | null): DataSource {
  const client = new DriveClient(() => auth.getToken());
  const fileIds = new Map<WritableDataFileName, string>();

  const handleError = (error: unknown, fileName?: string): never => {
    if (error instanceof DriveAuthError && error.status === 401) {
      auth.clearToken();
    }
    wrapDriveError(error, fileName);
  };

  async function writeFile<T>(
    fileName: WritableDataFileName,
    payload: T,
    schema: ZodType<T>,
    expected: DriveMetaPair,
  ): Promise<DriveMetaPair> {
    const fileId = fileIds.get(fileName);
    if (!fileId) {
      throw new DriveSetupError(`${fileName} est introuvable sur Drive : rechargez ou créez le fichier dans « Données ».`);
    }
    try {
      const meta = await client.writeJsonFile(fileId, fileName, payload, schema, expected);
      return pairOf(meta);
    } catch (error) {
      return handleError(error, fileName);
    }
  }

  return {
    kind: 'drive',
    now: () => new Date(),
    async load() {
      const folderId = getFolderId();
      if (!auth.isConfigured) throw new DriveSetupError('VITE_GOOGLE_CLIENT_ID est absent de la configuration.');
      if (!folderId) throw new DriveSetupError("Renseignez l'identifiant du dossier Drive « Données ».");
      if (!auth.getToken()) throw new DriveAuthError();

      const read = <T>(name: WritableDataFileName | 'git_snapshot.json', schema: ZodType<T>) =>
        client.readJsonFile(folderId, name, schema);
      try {
        const [projects, tickets, gates, snapshot] = await Promise.all([
          read('projects.json', ProjectsFileSchema),
          read('tickets.json', TicketsFileSchema),
          read('gates.json', GatesFileSchema),
          read('git_snapshot.json', GitSnapshotSchema),
        ]);
        if (!projects) throw new DriveSetupError(formatDrive404Message('projects.json'));

        fileIds.set('projects.json', projects.meta.id);
        if (tickets) fileIds.set('tickets.json', tickets.meta.id);
        if (gates) fileIds.set('gates.json', gates.meta.id);

        const emptyTickets: TicketsFile = { schema_version: 1, tickets: [] };
        const emptyGates: GatesFile = { schema_version: 1, gates: [] };
        return {
          projectsFile: projects.data,
          ticketsFile: tickets?.data ?? emptyTickets,
          gatesFile: gates?.data ?? emptyGates,
          snapshot: snapshot?.data ?? null,
          projectsMeta: pairOf(projects.meta),
          ticketsMeta: pairOf(tickets?.meta),
          gatesMeta: pairOf(gates?.meta),
        } satisfies WorkspaceData;
      } catch (error) {
        return handleError(error);
      }
    },
    saveProjects: (file, expected) => writeFile('projects.json', file, ProjectsFileSchema, expected),
    saveTickets: (file, expected) => writeFile('tickets.json', file, TicketsFileSchema, expected),
    saveGates: (file, expected) => writeFile('gates.json', file, GatesFileSchema, expected),
  };
}
