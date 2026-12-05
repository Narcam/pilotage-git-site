import { DEFAULT_BASE_PORT, buildValidationCommand, extractLocalPort } from './portAllocator';

/** Commande de recette locale pour une branche (port verrouillé via --strictPort). */
export function buildRecetteCommand(branch: string, urlValidation: string | null): string {
  if (branch === 'validation') return buildValidationCommand(urlValidation);
  const port = extractLocalPort(urlValidation) ?? DEFAULT_BASE_PORT;
  return `git checkout ${branch} && npm run dev -- --port ${port} --strictPort`;
}

/** Commande de promotion vers la branche suivante, ou `null` sur `master`/mono-branche. */
export function buildPromotionCommand(branch: string): string | null {
  if (branch === 'dev') return 'git checkout validation && git merge --no-ff dev';
  if (branch === 'validation') return 'git checkout master && git merge --no-ff validation';
  return null;
}

/** Commande de rollback non destructif (`git revert`) du dernier commit d'une branche. */
export function buildRollbackCommand(headShortHash: string | null): string | null {
  return headShortHash ? `git revert ${headShortHash} --no-edit` : null;
}

/** Commande de synchronisation globale des dépôts de pilotage (Hub Git). */
export const AUTOSYNC_COMMAND = 'cmd.exe /c "%USERPROFILE%\\.gemini\\config\\autosync.bat"';

/** Commande de synchronisation manuelle d'une application 3 branches. */
export function buildSyncCodeCommand(localPath: string): string {
  return `cmd.exe /c "${localPath}\\sync_code.bat"`;
}

/** Commandes de diagnostic copiables pour une alerte autosync.bat. */
export function buildDiagnosticCommands(localPath: string): string[] {
  return [`git -C "${localPath}" status`, `git -C "${localPath}" pull --rebase origin master`];
}
