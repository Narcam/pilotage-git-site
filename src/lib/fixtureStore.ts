import { z } from 'zod';
import {
  createInitialFixtureState,
  FIXTURE_STORAGE_KEY,
  type FixtureWorkspaceState,
} from './fixtureData';
import { GatesFileSchema, ProjectsFileSchema, TicketsFileSchema } from './schemas';

const RevisionMapSchema = z.object({ 'projects.json': z.string(), 'tickets.json': z.string(), 'gates.json': z.string() });

/** Partie « distante » simulée du Mode Fixture (le snapshot est reconstruit à chaque chargement). */
const StoredFixtureSchema = z.object({
  projectsFile: ProjectsFileSchema,
  ticketsFile: TicketsFileSchema,
  gatesFile: GatesFileSchema,
  revisions: RevisionMapSchema,
  md5Checksums: RevisionMapSchema,
});
export type StoredFixtureState = z.infer<typeof StoredFixtureSchema>;

function readFrom(storage: Storage | undefined): StoredFixtureState | null {
  try {
    const raw = storage?.getItem(FIXTURE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = StoredFixtureSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Lit l'état distant simulé : `localStorage` d'abord, puis le miroir `sessionStorage`
 * (qui survit à un `localStorage.clear()` au rechargement de l'onglet).
 */
export function readFixtureStore(): StoredFixtureState | null {
  return readFrom(globalThis.localStorage) ?? readFrom(globalThis.sessionStorage);
}

export function writeFixtureStore(state: StoredFixtureState): void {
  const payload = JSON.stringify(state);
  for (const storage of [globalThis.localStorage, globalThis.sessionStorage]) {
    try {
      storage?.setItem(FIXTURE_STORAGE_KEY, payload);
    } catch {
      // Stockage indisponible ou plein : le Mode Fixture reste fonctionnel en mémoire.
    }
  }
}

/** Charge (ou initialise) l'espace de travail Fixture ; le snapshot dépend de `stale`. */
export function loadFixtureWorkspace(options: { stale: boolean }): FixtureWorkspaceState {
  const initial = createInitialFixtureState({ staleSnapshot: options.stale });
  const stored = readFixtureStore();
  if (!stored) {
    writeFixtureStore(initial);
    return initial;
  }
  writeFixtureStore(stored);
  return { ...initial, ...stored, snapshot: initial.snapshot };
}
