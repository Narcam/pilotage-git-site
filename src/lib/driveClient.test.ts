import { afterEach, describe, expect, it, vi } from 'vitest';
import { DriveClient } from './driveClient';

function createStrictFetch(recordedThis: unknown[]): typeof fetch {
  return async function strictFetch(
    this: unknown,
    _input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    recordedThis.push(this);
    if (this !== undefined && this !== globalThis) {
      throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
    }

    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') !== 'Bearer test-token') {
      return new Response(null, { status: 401 });
    }

    return new Response(
      JSON.stringify({
        files: [
          {
            id: 'file-1',
            name: 'projects.json',
            headRevisionId: 'rev-1',
            md5Checksum: 'md5-1',
            version: '1',
            modifiedTime: '2026-01-01T00:00:00.000Z',
          },
        ],
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  };
}

describe('DriveClient — liaison this de fetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("n'invoque pas un fetch personnalisé avec this = DriveClient", async () => {
    const recordedThis: unknown[] = [];
    const strictFetch = createStrictFetch(recordedThis);
    const client = new DriveClient(() => 'test-token', strictFetch);

    const meta = await client.findFileInFolder('folder-1', 'projects.json');

    expect(recordedThis).toEqual([undefined]);
    expect(meta).toEqual({
      id: 'file-1',
      name: 'projects.json',
      headRevisionId: 'rev-1',
      md5Checksum: 'md5-1',
      version: '1',
      modifiedTime: '2026-01-01T00:00:00.000Z',
    });
  });

  it('utilise globalThis.fetch avec le bon récepteur par défaut', async () => {
    const recordedThis: unknown[] = [];
    const strictFetch = createStrictFetch(recordedThis);
    vi.stubGlobal('fetch', strictFetch);

    const client = new DriveClient(() => 'test-token');
    const meta = await client.findFileInFolder('folder-1', 'projects.json');

    expect(recordedThis).toEqual([globalThis]);
    expect(meta?.id).toBe('file-1');
  });

  it('bind globalThis.fetch quand window.fetch / globalThis.fetch est passé explicitement', async () => {
    const recordedThis: unknown[] = [];
    const strictFetch = createStrictFetch(recordedThis);
    vi.stubGlobal('fetch', strictFetch);

    const client = new DriveClient(() => 'test-token', globalThis.fetch);
    const meta = await client.findFileInFolder('folder-1', 'projects.json');

    expect(recordedThis).toEqual([globalThis]);
    expect(meta?.id).toBe('file-1');
  });
});
