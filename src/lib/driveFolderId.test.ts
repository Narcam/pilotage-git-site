import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDrive404Message, parseDriveFolderId } from './driveFolderId';
import { DRIVE_FOLDER_STORAGE_KEY } from './driveSource';
import { readStoredFolderId, storeFolderId } from './runtime';

describe('driveFolderId', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllEnvs();
  });

  it('accepte un ID direct et extrait automatiquement les URLs Google Drive', () => {
    expect(parseDriveFolderId('1AbCDefGhIjKlMnOpQrStUvWxYz1234')).toEqual({
      ok: true,
      folderId: '1AbCDefGhIjKlMnOpQrStUvWxYz1234',
    });
    expect(
      parseDriveFolderId('https://drive.google.com/drive/folders/1AbCDefGhIjKlMnOpQrStUvWxYz1234?usp=sharing'),
    ).toEqual({
      ok: true,
      folderId: '1AbCDefGhIjKlMnOpQrStUvWxYz1234',
    });
    expect(
      parseDriveFolderId('https://drive.google.com/drive/u/0/folders/1AbCDefGhIjKlMnOpQrStUvWxYz1234/'),
    ).toEqual({
      ok: true,
      folderId: '1AbCDefGhIjKlMnOpQrStUvWxYz1234',
    });
  });

  it('rejette les chaînes vides, adresses e-mail (@) et identifiants invalides', () => {
    expect(parseDriveFolderId('   ').ok).toBe(false);
    const emailRes = parseDriveFolderId('utilisateur@gmail.com');
    expect(emailRes.ok).toBe(false);
    if (!emailRes.ok) expect(emailRes.message).toMatch(/e-mail/i);
    expect(parseDriveFolderId('abc').ok).toBe(false);
  });

  it('utilise VITE_DRIVE_FOLDER_ID en repli et laisse localStorage prioritaire', () => {
    vi.stubEnv('VITE_DRIVE_FOLDER_ID', '1EnvFallbackFolderId98765');
    expect(readStoredFolderId()).toBe('1EnvFallbackFolderId98765');

    storeFolderId('1LocalOverrideFolderId123');
    expect(window.localStorage.getItem(DRIVE_FOLDER_STORAGE_KEY)).toBe('1LocalOverrideFolderId123');
    expect(readStoredFolderId()).toBe('1LocalOverrideFolderId123');
  });

  it('formate un message guidé sur erreur 404', () => {
    expect(formatDrive404Message('projects.json')).toMatch(/404.*Paramètres/);
  });
});
