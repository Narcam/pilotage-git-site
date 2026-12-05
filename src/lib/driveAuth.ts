export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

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
  signIn: () => Promise<void>;
  signOut: () => void;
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

/**
 * Authentification OAuth 2.0 (Google Identity Services, flux token implicite) via VITE_GOOGLE_CLIENT_ID.
 * shortcut: jeton conservé en mémoire uniquement (reconnexion à chaque rechargement), à persister si besoin.
 */
export function createDriveAuth(clientId: string | undefined): DriveAuth {
  let token: string | null = null;
  let expiresAt = 0;

  return {
    isConfigured: Boolean(clientId),
    getToken: () => (token && Date.now() < expiresAt ? token : null),
    async signIn() {
      if (!clientId) throw new Error('VITE_GOOGLE_CLIENT_ID est absent : connexion Google Drive impossible.');
      const gis = await loadGis();
      await new Promise<void>((resolve, reject) => {
        const client = gis.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: DRIVE_SCOPE,
          callback: (response) => {
            if (response.access_token) {
              token = response.access_token;
              expiresAt = Date.now() + (response.expires_in ?? 3600) * 1000 - 30_000;
              resolve();
            } else {
              reject(new Error(response.error ?? 'Autorisation Google refusée.'));
            }
          },
          error_callback: () => reject(new Error('Fenêtre de connexion Google fermée.')),
        });
        client.requestAccessToken({ prompt: token ? '' : 'consent' });
      });
    },
    signOut() {
      if (token) {
        void loadGis().then((gis) => gis.accounts.oauth2.revoke(token ?? ''));
      }
      token = null;
      expiresAt = 0;
    },
  };
}
