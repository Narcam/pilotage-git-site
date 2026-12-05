import type { Project } from './schemas';

export const DEFAULT_BASE_PORT = 5173;

/**
 * Extrait le numéro de port d'une URL locale de validation (localhost / 127.0.0.1).
 * Retourne null si l'URL est absente, invalide ou sans port explicite.
 */
export function extractLocalPort(url: string | null | undefined): number | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return null;
    }
    if (!parsed.port) return null;
    const port = Number.parseInt(parsed.port, 10);
    return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
  } catch {
    return null;
  }
}

/**
 * Recense les ports locaux occupés par les projets actifs (non archivés).
 */
export function getUsedPorts(projects: readonly Project[], excludeProjectId?: string): Map<number, Project> {
  const used = new Map<number, Project>();
  for (const project of projects) {
    if (project.archived) continue;
    if (excludeProjectId && project.id === excludeProjectId) continue;
    const port = extractLocalPort(project.url_validation);
    if (port !== null) {
      used.set(port, project);
    }
  }
  return used;
}

/**
 * Calcule le premier port libre à partir de basePort (5173 par défaut).
 */
export function getNextFreePort(projects: readonly Project[], basePort = DEFAULT_BASE_PORT): number {
  const used = getUsedPorts(projects);
  let candidate = basePort;
  while (used.has(candidate)) {
    candidate += 1;
  }
  return candidate;
}

/**
 * Construit l'URL locale de validation par défaut pour un nouveau projet.
 */
export function buildDefaultValidationUrl(projects: readonly Project[], basePort = DEFAULT_BASE_PORT): string {
  return `http://localhost:${getNextFreePort(projects, basePort)}`;
}

/**
 * Détecte une éventuelle collision de port avec un autre projet actif.
 */
export function findPortCollision(
  urlValidation: string | null | undefined,
  projects: readonly Project[],
  excludeProjectId?: string,
): { port: number; conflictingProject: Project } | null {
  const port = extractLocalPort(urlValidation);
  if (port === null) return null;
  const used = getUsedPorts(projects, excludeProjectId);
  const conflictingProject = used.get(port);
  return conflictingProject ? { port, conflictingProject } : null;
}

/**
 * Génère la commande verrouillée de recette locale (--strictPort) pour le tiroir de branche.
 */
export function buildValidationCommand(urlValidation: string | null | undefined, fallbackPort = DEFAULT_BASE_PORT): string {
  const port = extractLocalPort(urlValidation) ?? fallbackPort;
  return `git checkout validation && npm run dev -- --port ${port} --strictPort`;
}
