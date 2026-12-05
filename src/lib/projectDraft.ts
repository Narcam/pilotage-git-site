import { z } from 'zod';
import { ProjectSchema, type Project, type ProjectType } from './schemas';
import { normalizeText } from './search';

export interface ProjectDraft {
  name: string;
  type: ProjectType;
  localPath: string;
  pilotagePath?: string;
  urlValidation: string;
  urlProd?: string;
  dataPath: string;
}

export type DraftResult = { ok: true; project: Project } | { ok: false; message: string };
export type ProjectConfigImportResult =
  | { ok: true; patch: Partial<ProjectDraft> }
  | { ok: false; message: string };

const WINDOWS_PATH_RE = /^(?:[A-Za-z]:[\\/]|%USERPROFILE%[\\/]).+/;

const ProjectConfigImportSchema = z.object({
  project_name: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).optional(),
  code_root: z.string().trim().min(1).optional(),
  pilotage_root: z.string().trim().min(1).optional(),
  data_root: z.string().trim().min(1).optional(),
  dev_port: z.number().int().min(1024).max(65535).optional(),
});

/** Identifiant stable en kebab-case ASCII dérivé du nom (accents et séparateurs normalisés). */
export function slugifyProjectId(name: string): string {
  return normalizeText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Vérifie qu'un chemin Windows est absolu (`X:\...`, `X:/...`) ou basé sur `%USERPROFILE%\...`. */
export function isValidWindowsPath(value: string): boolean {
  const trimmed = value.trim();
  return WINDOWS_PATH_RE.test(trimmed);
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Parse un fichier `.agents/project_config.json` pour pré-remplir le formulaire `+ Projet`. */
export function parseProjectConfigJson(raw: string): ProjectConfigImportResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, message: 'Fichier project_config.json invalide (JSON mal formé).' };
  }

  const parsed = ProjectConfigImportSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, message: 'Le fichier project_config.json ne contient pas les champs attendus.' };
  }

  const cfg = parsed.data;
  const patch: Partial<ProjectDraft> = {};
  const importedName = cfg.project_name ?? cfg.name;
  if (importedName) patch.name = importedName;
  if (cfg.code_root) patch.localPath = cfg.code_root;
  if (cfg.pilotage_root) patch.pilotagePath = cfg.pilotage_root;
  if (cfg.data_root) patch.dataPath = cfg.data_root;
  if (cfg.dev_port) patch.urlValidation = `http://localhost:${cfg.dev_port}`;

  if (Object.keys(patch).length === 0) {
    return {
      ok: false,
      message: 'Aucune clé reconnue (code_root, pilotage_root, data_root, dev_port) dans ce fichier.',
    };
  }
  return { ok: true, patch };
}

/** Valide le brouillon (messages en français) puis construit un `Project` conforme au schéma Zod. */
export function validateDraft(draft: ProjectDraft, existing: readonly Project[]): DraftResult {
  const name = draft.name.trim();
  const localPath = draft.localPath.trim();
  const pilotagePath = (draft.pilotagePath ?? '').trim();
  const urlValidation = draft.urlValidation.trim();
  const urlProd = (draft.urlProd ?? '').trim();
  const dataPath = draft.dataPath.trim();
  const id = slugifyProjectId(name);
  const isApp = draft.type === 'app-3-branches';

  if (!name || !id) return { ok: false, message: 'Le nom du projet est obligatoire.' };
  if (!localPath) return { ok: false, message: 'Le chemin du dépôt Git est obligatoire.' };
  if (!isValidWindowsPath(localPath)) {
    return {
      ok: false,
      message: 'Le chemin du dépôt Git doit être un chemin Windows valide (ex. D:\\Antigravity\\Mon_Site ou %USERPROFILE%\\...).',
    };
  }
  if (isApp && pilotagePath && !isValidWindowsPath(pilotagePath)) {
    return {
      ok: false,
      message: 'Le chemin de pilotage doit être un chemin Windows valide (ex. D:\\Antigravity_Hub\\Mon_Projet).',
    };
  }
  if (dataPath && !isValidWindowsPath(dataPath)) {
    return {
      ok: false,
      message: 'Le chemin des données doit être un chemin Windows valide (ex. H:\\Mon Drive\\IA\\Mon_Projet\\Données).',
    };
  }
  if (isApp && urlValidation && !isHttpUrl(urlValidation)) {
    return { ok: false, message: "L'URL de validation locale n'est pas valide (http://localhost:<port>)." };
  }
  if (isApp && urlProd && !isHttpUrl(urlProd)) {
    return { ok: false, message: "L'URL de production n'est pas valide (https://...)." };
  }
  if (existing.some((project) => project.id === id)) {
    return { ok: false, message: 'Un projet portant ce nom existe déjà.' };
  }

  const parsed = ProjectSchema.safeParse({
    id,
    name,
    type: draft.type,
    local_path: localPath,
    pilotage_path: isApp && pilotagePath ? pilotagePath : null,
    data_path: dataPath || null,
    branches: isApp ? ['dev', 'validation', 'master'] : ['master'],
    url_validation: isApp && urlValidation ? urlValidation : null,
    url_prod: isApp && urlProd ? urlProd : null,
    autosync: !isApp,
    archived: false,
  });
  return parsed.success ? { ok: true, project: parsed.data } : { ok: false, message: 'Les champs saisis sont invalides.' };
}
