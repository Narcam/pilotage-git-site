import { ProjectSchema, type Project, type ProjectType } from './schemas';
import { normalizeText } from './search';

export interface ProjectDraft {
  name: string;
  type: ProjectType;
  localPath: string;
  urlValidation: string;
  dataPath: string;
}

export type DraftResult = { ok: true; project: Project } | { ok: false; message: string };

/** Identifiant stable en kebab-case ASCII dérivé du nom (accents et séparateurs normalisés). */
export function slugifyProjectId(name: string): string {
  return normalizeText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Valide le brouillon (messages en français) puis construit un `Project` conforme au schéma Zod. */
export function validateDraft(draft: ProjectDraft, existing: readonly Project[]): DraftResult {
  const name = draft.name.trim();
  const localPath = draft.localPath.trim();
  const urlValidation = draft.urlValidation.trim();
  const dataPath = draft.dataPath.trim();
  const id = slugifyProjectId(name);
  const isApp = draft.type === 'app-3-branches';

  if (!name || !id) return { ok: false, message: 'Le nom du projet est obligatoire.' };
  if (!localPath) return { ok: false, message: 'Le chemin local est obligatoire.' };
  if (isApp && urlValidation && !isHttpUrl(urlValidation)) {
    return { ok: false, message: "L'URL de validation locale n'est pas valide (http://localhost:<port>)." };
  }
  if (existing.some((project) => project.id === id)) {
    return { ok: false, message: 'Un projet portant ce nom existe déjà.' };
  }

  const parsed = ProjectSchema.safeParse({
    id,
    name,
    type: draft.type,
    local_path: localPath,
    pilotage_path: null,
    data_path: dataPath || null,
    branches: isApp ? ['dev', 'validation', 'master'] : ['master'],
    url_validation: isApp && urlValidation ? urlValidation : null,
    url_prod: null,
    autosync: !isApp,
    archived: false,
  });
  return parsed.success ? { ok: true, project: parsed.data } : { ok: false, message: 'Les champs saisis sont invalides.' };
}
