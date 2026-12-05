import { createDriveAuth, type DriveAuth } from './driveAuth';
import { DRIVE_FOLDER_STORAGE_KEY, createDriveSource } from './driveSource';
import { isFixtureModeActive } from './fixtureData';
import { createFixtureSource } from './fixtureSource';
import { readEnv } from './env';
import type { DataSource, FixtureScenario } from '../types';

export interface AppRuntime {
  source: DataSource;
  auth: DriveAuth;
}

export function readStoredFolderId(): string | null {
  try {
    const stored = window.localStorage.getItem(DRIVE_FOLDER_STORAGE_KEY)?.trim();
    if (stored) return stored;
  } catch {
    // Stockage local indisponible : repli sur la variable d'environnement éventuelle.
  }
  return readEnv().VITE_DRIVE_FOLDER_ID ?? null;
}

export function storeFolderId(folderId: string): void {
  try {
    window.localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, folderId.trim());
  } catch {
    // Stockage indisponible : l'identifiant devra être ressaisi à la prochaine session.
  }
}

function parseScenario(value: string | null): FixtureScenario {
  return value === 'loading' || value === 'empty' || value === 'error' ? value : 'normal';
}

/** Choisit la source de données : Mode Fixture (`?fixture=1`) ou Google Drive v3 (usage réel). */
export function createRuntime(search: string): AppRuntime {
  const env = readEnv();
  const auth = createDriveAuth(env.VITE_GOOGLE_CLIENT_ID);
  if (isFixtureModeActive(search, env.VITE_FIXTURE_MODE)) {
    const params = new URLSearchParams(search);
    const stale = params.get('stale') === '1' || params.get('stale') === 'true';
    return { source: createFixtureSource({ stale, scenario: parseScenario(params.get('state')) }), auth };
  }
  return { source: createDriveSource(auth, readStoredFolderId), auth };
}
