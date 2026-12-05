import { DEFAULT_BASE_PORT, extractLocalPort } from './portAllocator';
import type { Project, RepositorySnapshot } from './schemas';

export interface CommandItem {
  label: string;
  command: string;
}

export interface CommandScenario {
  id: string;
  title: string;
  items: CommandItem[];
}

/** Commande PowerShell globale de synchronisation des dépôts de pilotage (Hub Git). */
export const AUTOSYNC_COMMAND = 'cmd.exe /c "$env:USERPROFILE\\.gemini\\config\\autosync.bat"';

/** Commande de synchronisation manuelle d'une application 3 branches. */
export function buildSyncCodeCommand(localPath: string): string {
  return `cmd.exe /c "${localPath}\\sync_code.bat"`;
}

/** Commandes PowerShell de diagnostic copiables pour une alerte autosync.bat. */
export function buildDiagnosticCommands(localPath: string): string[] {
  return [`git -C "${localPath}" status -sb`, `git -C "${localPath}" pull --rebase`];
}

/** Scénarios PowerShell autonomes et chronologiques pour une Fiche Projet (0 `&&`). */
export function buildProjectScenarios(project: Project, repo?: RepositorySnapshot): CommandScenario[] {
  if (project.type === 'mono-branche') {
    return [
      {
        id: 'mono-sync',
        title: '1. Synchroniser le Hub privé & rafraîchir git_snapshot.json',
        items: [{ label: 'Synchronisation autosync.bat + statut', command: `${AUTOSYNC_COMMAND}; git -C "${project.local_path}" status -sb` }],
      },
      {
        id: 'mono-diag',
        title: '2. Diagnostic rapide',
        items: [{ label: 'Statut et 5 derniers commits', command: `git -C "${project.local_path}" status -sb; git -C "${project.local_path}" log -5 --oneline` }],
      },
    ];
  }

  const r = project.local_path;
  const port = extractLocalPort(project.url_validation) ?? DEFAULT_BASE_PORT;
  const masterHead = repo?.branches.master?.head?.short_hash ?? '<COMMIT>';

  const prepareItems: CommandItem[] = [
    {
      label: 'Promouvoir sur validation',
      command: `$r="${r}"; git -C $r checkout validation; git -C $r pull --ff-only origin validation; git -C $r merge --ff-only dev; git -C $r push origin validation; git -C $r status -sb`,
    },
    {
      label: 'Démarrer le serveur local',
      command: `Set-Location "${r}"; npm run dev -- --port ${port} --strictPort`,
    },
  ];

  if (project.pilotage_path) {
    prepareItems.push({
      label: 'Synchroniser le Hub & rafraîchir le snapshot',
      command: `${AUTOSYNC_COMMAND}; git -C "${project.pilotage_path}" status -sb`,
    });
  }

  return [
    {
      id: 'app-save-dev',
      title: '1. Après un dev (sauvegarder dev)',
      items: [{ label: 'Exécuter sync_code.bat', command: buildSyncCodeCommand(r) }],
    },
    {
      id: 'app-recette',
      title: '2. Préparer la recette (dev → validation)',
      items: prepareItems,
    },
    {
      id: 'app-prod',
      title: '3. Monter en production (validation → master + tag)',
      items: [
        {
          label: 'Promouvoir validation → master + tag',
          command: `$r="${r}"; git -C $r checkout master; git -C $r pull --ff-only origin master; git -C $r merge --ff-only validation; git -C $r tag vX.Y; git -C $r push origin master --tags; git -C $r checkout dev; git -C $r status -sb`,
        },
      ],
    },
    {
      id: 'app-rollback',
      title: '4. Retour sur dev & Rollback sécurisé (git revert)',
      items: [
        { label: 'Retour sur dev', command: `$r="${r}"; git -C $r checkout dev; git -C $r status -sb` },
        {
          label: 'Rollback master (git revert)',
          command: `$r="${r}"; git -C $r checkout master; git -C $r revert --no-edit ${masterHead}; git -C $r push origin master; git -C $r checkout dev`,
        },
      ],
    },
  ];
}

/** Commande PowerShell autonome de recette locale pour le tiroir de branche. */
export function buildBranchRecetteCommand(project: Project, branch: string): string {
  const port = extractLocalPort(project.url_validation) ?? DEFAULT_BASE_PORT;
  return `git -C "${project.local_path}" checkout ${branch}; Set-Location "${project.local_path}"; npm run dev -- --port ${port} --strictPort`;
}

/** Commande PowerShell autonome de promotion pour le tiroir de branche, ou `null` sur `master`. */
export function buildBranchPromotionCommand(project: Project, branch: string): string | null {
  const r = project.local_path;
  if (branch === 'dev') {
    return `$r="${r}"; git -C $r checkout validation; git -C $r pull --ff-only origin validation; git -C $r merge --ff-only dev; git -C $r push origin validation; git -C $r status -sb`;
  }
  if (branch === 'validation') {
    return `$r="${r}"; git -C $r checkout master; git -C $r pull --ff-only origin master; git -C $r merge --ff-only validation; git -C $r tag vX.Y; git -C $r push origin master --tags; git -C $r checkout dev; git -C $r status -sb`;
  }
  return null;
}

/** Commande PowerShell autonome de rollback non destructif (`git revert`) pour le tiroir de branche. */
export function buildBranchRollbackCommand(project: Project, branch: string, headShortHash: string | null): string | null {
  if (!headShortHash) return null;
  const r = project.local_path;
  if (branch === 'master') {
    return `$r="${r}"; git -C $r checkout master; git -C $r revert --no-edit ${headShortHash}; git -C $r push origin master; git -C $r checkout dev`;
  }
  return `$r="${r}"; git -C $r checkout ${branch}; git -C $r revert --no-edit ${headShortHash}; git -C $r status -sb`;
}
