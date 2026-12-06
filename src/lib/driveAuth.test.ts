import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DRIVE_TOKEN_STORAGE_KEY, createDriveAuth } from './driveAuth';
import { createDriveSource } from './driveSource';

function stubGis(options: {
  accessToken?: string;
  expiresIn?: number;
  onRequest?: (overrides?: { prompt?: string }) => void;
  onRevoke?: (token: string) => void;
}) {
  const gis = {
    accounts: {
      oauth2: {
        initTokenClient: (config: { callback: (res: { access_token?: string; expires_in?: number }) => void }) => ({
          requestAccessToken: (overrides?: { prompt?: string }) => {
            options.onRequest?.(overrides);
            config.callback({
              access_token: options.accessToken ?? 'tok-drive-1',
              expires_in: options.expiresIn,
            });
          },
        }),
        revoke: (token: string) => {
          options.onRevoke?.(token);
        },
      },
    },
  };
  (window as unknown as { google?: unknown }).google = gis;
}

describe('driveAuth — persistance localStorage et purge 401', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (window as unknown as { google?: unknown }).google;
  });

  it('sauvegarde le jeton avec marge de 60s, utilise prompt="" et restaure automatiquement', async () => {
    const prompts: Array<string | undefined> = [];
    stubGis({
      accessToken: 'tok-abc',
      expiresIn: 3600,
      onRequest: (overrides) => prompts.push(overrides?.prompt),
    });

    const auth1 = createDriveAuth('client-id-1');
    await auth1.signIn();

    expect(prompts).toEqual(['']);
    expect(auth1.getToken()).toBe('tok-abc');

    const stored = JSON.parse(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY) ?? '{}') as {
      accessToken?: string;
      expiresAt?: number;
    };
    expect(stored.accessToken).toBe('tok-abc');
    expect(stored.expiresAt).toBe(Date.now() + (3600 - 60) * 1000);

    const auth2 = createDriveAuth('client-id-1');
    expect(auth2.getToken()).toBe('tok-abc');
  });

  it('applique un repli de 3500s (moins 60s de marge) quand expires_in est absent', async () => {
    stubGis({ accessToken: 'tok-fallback' });
    const auth = createDriveAuth('client-id-1');
    await auth.signIn();

    const stored = JSON.parse(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY) ?? '{}') as {
      expiresAt?: number;
    };
    expect(stored.expiresAt).toBe(Date.now() + (3500 - 60) * 1000);
  });

  it('purge automatiquement un jeton expiré au chargement et après écoulement du délai', async () => {
    window.localStorage.setItem(
      DRIVE_TOKEN_STORAGE_KEY,
      JSON.stringify({ accessToken: 'tok-expired', expiresAt: Date.now() - 1000 }),
    );
    const expiredAuth = createDriveAuth('client-id-1');
    expect(expiredAuth.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();

    stubGis({ accessToken: 'tok-short', expiresIn: 120 });
    const auth = createDriveAuth('client-id-1');
    await auth.signIn();
    expect(auth.getToken()).toBe('tok-short');

    vi.advanceTimersByTime(60_000);
    expect(auth.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('résiste à un JSON corrompu ou une structure invalide en purgeant la clé', () => {
    window.localStorage.setItem(DRIVE_TOKEN_STORAGE_KEY, '{corrupted-json');
    const auth1 = createDriveAuth('client-id-1');
    expect(auth1.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();

    window.localStorage.setItem(DRIVE_TOKEN_STORAGE_KEY, JSON.stringify({ accessToken: '', expiresAt: 'bad' }));
    const auth2 = createDriveAuth('client-id-1');
    expect(auth2.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('efface mémoire et localStorage lors de signOut et clearToken', async () => {
    const revoked: string[] = [];
    stubGis({ accessToken: 'tok-bye', expiresIn: 3600, onRevoke: (t) => revoked.push(t) });

    const auth = createDriveAuth('client-id-1');
    await auth.signIn();
    auth.signOut();

    expect(auth.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();
    await Promise.resolve();
    expect(revoked).toEqual(['tok-bye']);

    await auth.signIn();
    expect(auth.getToken()).toBe('tok-bye');
    auth.clearToken();
    expect(auth.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('purge immédiatement le jeton lors d’une réponse HTTP 401 sur Drive', async () => {
    stubGis({ accessToken: 'tok-401', expiresIn: 3600 });
    const auth = createDriveAuth('client-id-1');
    await auth.signIn();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 401 })),
    );

    const source = createDriveSource(auth, () => 'folder-1234567890');
    await expect(source.load()).rejects.toThrow();
    expect(auth.getToken()).toBeNull();
    expect(window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY)).toBeNull();
  });
});
