import type { ZodType } from 'zod';
import type { DataSource, DriveMetaPair, WorkspaceData } from '../types';
import type { DriveAuth } from './driveAuth';
import { DriveAuthError, DriveClient, type DriveFileMeta, type WritableDataFileName } from './driveClient';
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

const pairOf = (meta: DriveFileMeta): DriveMetaPair => ({
  headRevisionId: meta.headRevisionId,
  md5Checksum: meta.md5Checksum,
});

/** Source de données réelle : Google Drive v3 (dossier `Données/`), écriture limitée à projects.json. */
export function createDriveSource(auth: DriveAuth, getFolderId: () => string | null): DataSource {
  const client = new DriveClient(() => auth.getToken());
  const fileIds = new Map<WritableDataFileName, string>();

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
      const [projects, tickets, gates, snapshot] = await Promise.all([
        read('projects.json', ProjectsFileSchema),
        read('tickets.json', TicketsFileSchema),
        read('gates.json', GatesFileSchema),
        read('git_snapshot.json', GitSnapshotSchema),
      ]);
      if (!projects) throw new DriveSetupError('projects.json est introuvable dans le dossier Drive indiqué.');

      fileIds.set('projects.json', projects.meta.id);
      const emptyTickets: TicketsFile = { schema_version: 1, tickets: [] };
      const emptyGates: GatesFile = { schema_version: 1, gates: [] };
      return {
        projectsFile: projects.data,
        ticketsFile: tickets?.data ?? emptyTickets,
        gatesFile: gates?.data ?? emptyGates,
        snapshot: snapshot?.data ?? null,
        projectsMeta: pairOf(projects.meta),
      } satisfies WorkspaceData;
    },
    async saveProjects(file, expected) {
      const fileId = fileIds.get('projects.json');
      if (!fileId) throw new DriveSetupError('Rechargez les données avant d’enregistrer.');
      const meta = await client.writeJsonFile(fileId, 'projects.json', file, ProjectsFileSchema, expected);
      return pairOf(meta);
    },
  };
}
