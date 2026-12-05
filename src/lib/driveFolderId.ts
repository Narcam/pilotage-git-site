export type DriveFolderIdResult = { ok: true; folderId: string } | { ok: false; message: string };

const DRIVE_FOLDER_URL_RE = /^https?:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/i;
const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,}$/;

/**
 * Valide et normalise l'identifiant d'un dossier Google Drive :
 * - rejette les adresses e-mail (@)
 * - extrait automatiquement l'ID d'une URL Google Drive (/folders/<ID> ou /u/0/folders/<ID>)
 * - vérifie le format alphanumérique de l'ID Drive
 */
export function parseDriveFolderId(raw: string): DriveFolderIdResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: "Renseignez l'identifiant du dossier Drive « Données »." };
  }
  if (trimmed.includes('@')) {
    return {
      ok: false,
      message: "Saisissez l'identifiant (ou l'URL) du dossier Google Drive, pas une adresse e-mail.",
    };
  }

  const urlMatch = DRIVE_FOLDER_URL_RE.exec(trimmed);
  const candidate = urlMatch?.[1] ?? trimmed;
  if (!DRIVE_ID_RE.test(candidate)) {
    return {
      ok: false,
      message:
        "Identifiant de dossier Drive invalide : copiez l'ID après /folders/ dans l'URL du dossier « Données ».",
    };
  }
  return { ok: true, folderId: candidate };
}

/** Message guidé affiché lors d'une erreur 404 sur l'API Google Drive. */
export function formatDrive404Message(fileName?: string): string {
  const target = fileName ? `${fileName} ou le dossier Drive` : 'Le dossier Drive « Données »';
  return `${target} est introuvable (404). Vérifiez l'identifiant du dossier dans Paramètres.`;
}
