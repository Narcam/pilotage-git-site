export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
export const DRIVE_TOKEN_STORAGE_KEY = 'pilotage-git:drive-token';
const GIS_SRC = 'https://accounts.google.com/gsi/client';
const EXPIRY_MARGIN_SEC = 60;
const FALLBACK_EXPIRES_IN_SEC = 3500;

interface StoredDriveToken {
  accessToken: string;
  expiresAt: number;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void;
}

interface GisApi {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: GisTokenResponse) => void;
        error_callback?: () => void;
      }) => GisTokenClient;
      revoke: (token: string, done?: () => void) => void;
    };
  };
}

export interface DriveAuth {
  isConfigured: boolean;
  getToken: () => string | null;
  clearToken: () => void;
  signIn: () => Promise<void>;
  signOut: () => void;
}

function removeStoredToken(): void {
  try {
    window.localStorage.removeItem(DRIVE_TOKEN_STORAGE_KEY);
  } catch {
    // Stockage local indisponible.
  }
}

function writeStoredToken(accessToken: string, expiresAt: number): void {
  try {
    window.localStorage.setItem(DRIVE_TOKEN_STORAGE_KEY, JSON.stringify({ accessToken, expiresAt }));
  } catch {
    // Stockage local indisponible : jeton conservé en mémoire pour la session courante.
  }
}

function readStoredToken(now = Date.now()): StoredDriveToken | null {
  try {
    const raw = window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as { accessToken?: unknown }).accessToken !== 'string' ||
      (parsed as { accessToken: string }).accessToken.length === 0 ||
      typeof (parsed as { expiresAt?: unknown }).expiresAt !== 'number' ||
      !Number.isFinite((parsed as { expiresAt: number }).expiresAt)
    ) {
      removeStoredToken();
      return null;
    }
    const entry = parsed as StoredDriveToken;
    if (now >= entry.expiresAt) {
      removeStoredToken();
      return null;
    }
    return entry;
  } catch {
    removeStoredToken();
    return null;
  }
}

function loadGis(): Promise<GisApi> {
  const existing = (window as unknown as { google?: GisApi }).google;
  if (existing?.accounts?.oauth2) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const loaded = (window as unknown as { google?: GisApi }).google;
      if (loaded) resolve(loaded);
      else reject(new Error('Google Identity Services indisponible.'));
    };
    script.onerror = () => reject(new Error('Impossible de charger Google Identity Services.'));
    document.head.appendChild(script);
  });
}

/** Authentification OAuth 2.0 (Google Identity Services, flux token implicite) avec persistance localStorage. */
export function createDriveAuth(clientId: string | undefined): DriveAuth {
  const initial = readStoredToken();
  let token: string | null = initial?.accessToken ?? null;
  let expiresAt = initial?.expiresAt ?? 0;

  const clearToken = () => {
    token = null;
    expiresAt = 0;
    removeStoredToken();
  };

  return {
    isConfigured: Boolean(clientId),
    getToken: () => {
      if (token !== null) {
        if (Date.now() < expiresAt) return token;
        clearToken();
        return null;
      }
      const restored = readStoredToken();
      if (!restored) return null;
      token = restored.accessToken;
      expiresAt = restored.expiresAt;
      return token;
    },
    clearToken,
    async signIn() {
      if (!clientId) throw new Error('VITE_GOOGLE_CLIENT_ID est absent : connexion Google Drive impossible.');
      const gis = await loadGis();
      await new Promise<void>((resolve, reject) => {
        const client = gis.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: DRIVE_SCOPE,
          callback: (response) => {
            if (response.access_token) {
              const expiresInSec =
                typeof response.expires_in === 'number' &&
                Number.isFinite(response.expires_in) &&
                response.expires_in > 0
                  ? response.expires_in
                  : FALLBACK_EXPIRES_IN_SEC;
              token = response.access_token;
              expiresAt = Date.now() + Math.max(0, expiresInSec - EXPIRY_MARGIN_SEC) * 1000;
              writeStoredToken(token, expiresAt);
              resolve();
            } else {
              reject(new Error(response.error ?? 'Autorisation Google refusée.'));
            }
          },
          error_callback: () => reject(new Error('Fenêtre de connexion Google fermée.')),
        });
        client.requestAccessToken({ prompt: '' });
      });
    },
    signOut() {
      const current = token;
      clearToken();
      if (current) {
        void loadGis()
          .then((gis) => gis.accounts.oauth2.revoke(current))
          .catch(() => undefined);
      }
    },
  };
}
