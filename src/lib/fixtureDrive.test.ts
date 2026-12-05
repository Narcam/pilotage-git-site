import { beforeEach, describe, expect, it } from 'vitest';
import { DriveConflictError } from './driveClient';
import { createFixtureDriveClient, fixtureFileId } from './fixtureDrive';
import { readFixtureStore, writeFixtureStore, loadFixtureWorkspace } from './fixtureStore';
import { ProjectsFileSchema } from './schemas';

describe('conflit preflight (Drive v3 couche 2, backend Fixture)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('écrit puis incrémente headRevisionId / md5Checksum', async () => {
    const state = loadFixtureWorkspace({ stale: false });
    const client = createFixtureDriveClient();
    const meta = await client.writeJsonFile(
      fixtureFileId('projects.json'),
      'projects.json',
      state.projectsFile,
      ProjectsFileSchema,
      { headRevisionId: state.revisions['projects.json'], md5Checksum: state.md5Checksums['projects.json'] },
    );
    expect(meta.headRevisionId).toBe('fixture-rev-2');
    expect(readFixtureStore()?.revisions['projects.json']).toBe('fixture-rev-2');
  });

  it('lève DriveConflictError si headRevisionId ou md5Checksum ont dérivé', async () => {
    const state = loadFixtureWorkspace({ stale: false });
    const stored = readFixtureStore();
    if (!stored) throw new Error('état fixture attendu');
    writeFixtureStore({
      ...stored,
      revisions: { ...stored.revisions, 'projects.json': 'fixture-rev-remote-conflict' },
      md5Checksums: { ...stored.md5Checksums, 'projects.json': 'fixture-md5-remote-conflict' },
    });

    const client = createFixtureDriveClient();
    await expect(
      client.writeJsonFile(fixtureFileId('projects.json'), 'projects.json', state.projectsFile, ProjectsFileSchema, {
        headRevisionId: 'fixture-rev-1',
        md5Checksum: 'fixture-md5-projects-1',
      }),
    ).rejects.toBeInstanceOf(DriveConflictError);
    expect(readFixtureStore()?.revisions['projects.json']).toBe('fixture-rev-remote-conflict');
  });

  it('refuse toute écriture de git_snapshot.json (lecture seule)', async () => {
    const state = loadFixtureWorkspace({ stale: false });
    const client = createFixtureDriveClient();
    await expect(
      client.writeJsonFile(
        'fixture:git_snapshot.json',
        'git_snapshot.json' as 'projects.json',
        state.projectsFile,
        ProjectsFileSchema,
        null,
      ),
    ).rejects.toThrow(/lecture seule/);
  });

  it('survit à un localStorage.clear() grâce au miroir sessionStorage', () => {
    loadFixtureWorkspace({ stale: false });
    window.localStorage.clear();
    expect(readFixtureStore()?.revisions['projects.json']).toBe('fixture-rev-1');
  });
});
