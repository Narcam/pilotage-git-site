import { DriveClient, type DriveFileMeta, type WritableDataFileName } from './driveClient';
import { GatesFileSchema, ProjectsFileSchema, TicketsFileSchema } from './schemas';
import { readFixtureStore, writeFixtureStore, type StoredFixtureState } from './fixtureStore';

const FILE_ID_PREFIX = 'fixture:';
const WRITABLE: readonly WritableDataFileName[] = ['projects.json', 'tickets.json', 'gates.json'];

export const fixtureFileId = (fileName: WritableDataFileName): string => `${FILE_ID_PREFIX}${fileName}`;

function isWritable(name: string): name is WritableDataFileName {
  return (WRITABLE as readonly string[]).includes(name);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function metaOf(state: StoredFixtureState, name: WritableDataFileName): DriveFileMeta {
  return {
    id: fixtureFileId(name),
    name,
    headRevisionId: state.revisions[name],
    md5Checksum: state.md5Checksums[name],
    version: state.revisions[name],
    modifiedTime: null,
  };
}

function nextRevision(current: string): number {
  return Number(/(\d+)$/.exec(current)?.[1] ?? '1') + 1;
}

function applyBody(state: StoredFixtureState, name: WritableDataFileName, body: unknown): StoredFixtureState {
  const next = nextRevision(state.revisions[name]);
  const bumped = {
    revisions: { ...state.revisions, [name]: `fixture-rev-${next}` },
    md5Checksums: { ...state.md5Checksums, [name]: `fixture-md5-${name}-${next}` },
  };
  if (name === 'projects.json') return { ...state, ...bumped, projectsFile: ProjectsFileSchema.parse(body) };
  if (name === 'tickets.json') return { ...state, ...bumped, ticketsFile: TicketsFileSchema.parse(body) };
  return { ...state, ...bumped, gatesFile: GatesFileSchema.parse(body) };
}

/** Implémentation de `fetch` simulant les endpoints Drive v3 utilisés (métadonnées + PATCH). */
export function createFixtureFetch(): typeof fetch {
  return async (input, init) => {
    const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const name = decodeURIComponent(new URL(href).pathname.split('/').pop() ?? '').replace(FILE_ID_PREFIX, '');
    const state = readFixtureStore();
    if (!state || !isWritable(name)) return jsonResponse({ error: 'not_found' }, 404);

    if ((init?.method ?? 'GET').toUpperCase() === 'PATCH') {
      const updated = applyBody(state, name, JSON.parse(String(init?.body ?? 'null')));
      writeFixtureStore(updated);
      return jsonResponse(metaOf(updated, name));
    }
    return jsonResponse(metaOf(state, name));
  };
}

/** Client Drive v3 réel branché sur le faux backend Fixture (preflight réellement exécuté). */
export function createFixtureDriveClient(): DriveClient {
  return new DriveClient(() => 'fixture-token', createFixtureFetch());
}
