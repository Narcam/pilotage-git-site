import type { z } from 'zod';

export const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
export const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export type WritableDataFileName = 'projects.json' | 'tickets.json' | 'gates.json';
export type DataFileName = WritableDataFileName | 'git_snapshot.json';

export interface DriveFileMeta {
  id: string;
  name: string;
  headRevisionId: string | null;
  md5Checksum: string | null;
  version: string | null;
  modifiedTime: string | null;
}

export interface DriveExpectedState {
  headRevisionId?: string | null;
  md5Checksum?: string | null;
}

export interface DriveReadResult<T> {
  meta: DriveFileMeta;
  data: T;
}

export class DriveAuthError extends Error {
  readonly status?: number;

  constructor(message = 'Session Google Drive expirée ou non autorisée.', status?: number) {
    super(message);
    this.name = 'DriveAuthError';
    this.status = status;
  }
}

export class DriveConflictError extends Error {
  readonly fileName: string;
  readonly expectedRevisionId: string | null;
  readonly remoteRevisionId: string | null;
  readonly expectedMd5Checksum: string | null;
  readonly remoteMd5Checksum: string | null;

  constructor(
    fileName: string,
    expectedRevisionId: string | null,
    remoteRevisionId: string | null,
    expectedMd5Checksum: string | null = null,
    remoteMd5Checksum: string | null = null,
  ) {
    super(
      `Conflit de version sur ${fileName} : une version plus récente existe sur Google Drive.`,
    );
    this.name = 'DriveConflictError';
    this.fileName = fileName;
    this.expectedRevisionId = expectedRevisionId;
    this.remoteRevisionId = remoteRevisionId;
    this.expectedMd5Checksum = expectedMd5Checksum;
    this.remoteMd5Checksum = remoteMd5Checksum;
  }
}

/**
 * Client Google Drive API v3 (défense couches 1 + 2 : preflight headRevisionId/md5Checksum + 409/412).
 * La couche 3 (keepForever: true) est volontairement non activée sur Pilotage Git.
 */
export class DriveClient {
  private readonly getAccessToken: () => string | null;
  private readonly fetchImpl: typeof fetch;

  constructor(getAccessToken: () => string | null, fetchImpl?: typeof fetch) {
    this.getAccessToken = getAccessToken;
    if (!fetchImpl) {
      this.fetchImpl = (input, init) => globalThis.fetch(input, init);
    } else if (fetchImpl === globalThis.fetch) {
      this.fetchImpl = globalThis.fetch.bind(globalThis);
    } else {
      this.fetchImpl = (input, init) => fetchImpl(input, init);
    }
  }

  private requireToken(): string {
    const token = this.getAccessToken();
    if (!token) {
      throw new DriveAuthError();
    }
    return token;
  }

  private async authorizedFetch(url: string, init?: RequestInit): Promise<Response> {
    const token = this.requireToken();
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${token}`);

    const response = await this.fetchImpl(url, { ...init, headers });
    if (response.status === 401 || response.status === 403) {
      throw new DriveAuthError(undefined, response.status);
    }
    return response;
  }

  /**
   * Localise un fichier JSON par nom exact dans un dossier Drive parent (non supprimé).
   */
  async findFileInFolder(folderId: string, fileName: DataFileName): Promise<DriveFileMeta | null> {
    const escapedName = fileName.replace(/'/g, "\\'");
    const q = `name = '${escapedName}' and '${folderId}' in parents and trashed = false`;
    const params = new URLSearchParams({
      q,
      fields: 'files(id,name,headRevisionId,md5Checksum,version,modifiedTime)',
      pageSize: '1',
    });

    const res = await this.authorizedFetch(`${DRIVE_API_BASE}/files?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Impossible de rechercher ${fileName} sur Google Drive (HTTP ${res.status}).`);
    }

    const payload = (await res.json()) as { files?: Array<Partial<DriveFileMeta>> };
    const first = payload.files?.[0];
    if (!first?.id || !first.name) return null;

    return {
      id: first.id,
      name: first.name,
      headRevisionId: first.headRevisionId ?? null,
      md5Checksum: first.md5Checksum ?? null,
      version: first.version ?? null,
      modifiedTime: first.modifiedTime ?? null,
    };
  }

  /**
   * Récupère les métadonnées fraîches d'un fichier (utilisé pour le contrôle preflight).
   */
  async getFileMeta(fileId: string): Promise<DriveFileMeta> {
    const params = new URLSearchParams({
      fields: 'id,name,headRevisionId,md5Checksum,version,modifiedTime',
    });
    const res = await this.authorizedFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Impossible de lire les métadonnées Drive (HTTP ${res.status}).`);
    }
    const raw = (await res.json()) as Partial<DriveFileMeta>;
    return {
      id: raw.id ?? fileId,
      name: raw.name ?? '',
      headRevisionId: raw.headRevisionId ?? null,
      md5Checksum: raw.md5Checksum ?? null,
      version: raw.version ?? null,
      modifiedTime: raw.modifiedTime ?? null,
    };
  }

  /**
   * Lit et valide un fichier JSON Drive via son schéma Zod.
   */
  async readJsonFile<T>(
    folderId: string,
    fileName: DataFileName,
    schema: z.ZodType<T>,
  ): Promise<DriveReadResult<T> | null> {
    const meta = await this.findFileInFolder(folderId, fileName);
    if (!meta) return null;

    const res = await this.authorizedFetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(meta.id)}?alt=media`,
    );
    if (!res.ok) {
      throw new Error(`Impossible de télécharger ${fileName} (HTTP ${res.status}).`);
    }

    const json: unknown = await res.json();
    const data = schema.parse(json);
    return { meta, data };
  }

  /**
   * Écrit un fichier JSON propriétaire App web avec contrôle preflight (headRevisionId / md5Checksum).
   * Interdit l'écriture de git_snapshot.json (typage WritableDataFileName + garde runtime).
   */
  async writeJsonFile<T>(
    fileId: string,
    fileName: WritableDataFileName,
    payload: T,
    schema: z.ZodType<T>,
    expected: string | DriveExpectedState | null,
  ): Promise<DriveFileMeta> {
    if ((fileName as string) === 'git_snapshot.json') {
      throw new Error('git_snapshot.json est strictement en lecture seule côté App web.');
    }

    const validated = schema.parse(payload);
    const expectedRevisionId =
      typeof expected === 'string' || expected === null ? expected : (expected.headRevisionId ?? null);
    const expectedMd5Checksum =
      typeof expected === 'object' && expected !== null ? (expected.md5Checksum ?? null) : null;

    // Couche 2 : contrôle preflight headRevisionId + md5Checksum juste avant PATCH
    if (expectedRevisionId !== null || expectedMd5Checksum !== null) {
      const currentMeta = await this.getFileMeta(fileId);
      const revDrift =
        expectedRevisionId !== null &&
        currentMeta.headRevisionId !== null &&
        currentMeta.headRevisionId !== expectedRevisionId;
      const md5Drift =
        expectedMd5Checksum !== null &&
        currentMeta.md5Checksum !== null &&
        currentMeta.md5Checksum !== expectedMd5Checksum;

      if (revDrift || md5Drift) {
        throw new DriveConflictError(
          fileName,
          expectedRevisionId,
          currentMeta.headRevisionId,
          expectedMd5Checksum,
          currentMeta.md5Checksum,
        );
      }
    }

    const params = new URLSearchParams({
      uploadType: 'media',
      fields: 'id,name,headRevisionId,md5Checksum,version,modifiedTime',
    });

    const res = await this.authorizedFetch(
      `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?${params.toString()}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: `${JSON.stringify(validated, null, 2)}\n`,
      },
    );

    if (res.status === 409 || res.status === 412) {
      throw new DriveConflictError(fileName, expectedRevisionId, null, expectedMd5Checksum, null);
    }
    if (!res.ok) {
      throw new Error(`Échec de l'enregistrement de ${fileName} sur Google Drive (HTTP ${res.status}).`);
    }

    const updated = (await res.json()) as Partial<DriveFileMeta>;
    return {
      id: updated.id ?? fileId,
      name: updated.name ?? fileName,
      headRevisionId: updated.headRevisionId ?? null,
      md5Checksum: updated.md5Checksum ?? null,
      version: updated.version ?? null,
      modifiedTime: updated.modifiedTime ?? null,
    };
  }
}
