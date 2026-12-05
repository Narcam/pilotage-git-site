import { DEFAULT_BASE_PORT, extractLocalPort } from './portAllocator';
import type { Project, RepositorySnapshot } from './schemas';

export type ScenarioColumnKey = 'dev' | 'validation' | 'master';

export interface CommandStep {
  id: string;
  label: string;
  description: string;
  command: string;
}

export interface CommandGroup {
  id: string;
  title: string;
  steps: CommandStep[];
}

export interface CommandColumn {
  key: ScenarioColumnKey;
  label: ScenarioColumnKey;
  groups: CommandGroup[];
}

export type ProjectCommandsModel =
  | {
      mode: 'three-columns';
      columns: [CommandColumn, CommandColumn, CommandColumn];
      defaultStepId: string;
    }
  | {
      mode: 'mono-branch';
      steps: CommandStep[];
      defaultStepId: string;
    };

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

/** Scénarios PowerShell structurés par environnement pour une Fiche Projet (0 `&&`). */
export function buildProjectScenarios(project: Project, repo?: RepositorySnapshot): ProjectCommandsModel {
  if (project.type === 'mono-branche') {
    return {
      mode: 'mono-branch',
      defaultStepId: 'mono-sync',
      steps: [
        {
          id: 'mono-sync',
          label: '1. Synchro Hub & snapshot',
          description: 'Synchronise le Hub privé et vérifie l’état Git local du dépôt.',
          command: `${AUTOSYNC_COMMAND}; git -C "${project.local_path}" status -sb`,
        },
        {
          id: 'mono-diag',
          label: '2. Diagnostic rapide',
          description: 'Affiche le statut Git courant et les 5 derniers commits.',
          command: `git -C "${project.local_path}" status -sb; git -C "${project.local_path}" log -5 --oneline`,
        },
      ],
    };
  }

  const r = project.local_path;
  const port = extractLocalPort(project.url_validation) ?? DEFAULT_BASE_PORT;
  const masterHead = repo?.branches.master?.head?.short_hash ?? '<COMMIT>';

  const validationSteps: CommandStep[] = [
    {
      id: 'val-promote',
      label: '1. Promouvoir dev → validation',
      description: 'Met à jour validation en fast-forward depuis dev et pousse sur GitHub.',
      command: `$r="${r}"; git -C $r checkout validation; git -C $r pull --ff-only origin validation; git -C $r merge --ff-only dev; git -C $r push origin validation; git -C $r status -sb`,
    },
  ];

  if (project.pilotage_path) {
    validationSteps.push({
      id: 'val-autosync',
      label: '2. Synchro Hub & snapshot',
      description: 'Synchronise le Hub privé et met à jour git_snapshot.json avec le nouveau commit de validation.',
      command: `${AUTOSYNC_COMMAND}; git -C "${project.pilotage_path}" status -sb`,
    });
  }

  validationSteps.push({
    id: 'val-serve',
    label: project.pilotage_path ? `3. Lancer serveur (:${port})` : `2. Lancer serveur (:${port})`,
    description: `Démarre le serveur local de recette sur le port ${port}.`,
    command: `Set-Location "${r}"; npm run dev -- --port ${port} --strictPort`,
  });

  const masterProdSteps: CommandStep[] = [
    {
      id: 'master-promote',
      label: '1. Promouvoir validation → master + tag',
      description: 'Met à jour master depuis validation, crée le tag de version, pousse sur GitHub puis revient sur dev.',
      command: `$r="${r}"; git -C $r checkout master; git -C $r pull --ff-only origin master; git -C $r merge --ff-only validation; git -C $r tag vX.Y; git -C $r push origin master --tags; git -C $r checkout dev; git -C $r status -sb`,
    },
  ];

  if (project.pilotage_path) {
    masterProdSteps.push({
      id: 'master-autosync',
      label: '2. Synchro Hub & snapshot',
      description: 'Synchronise le Hub privé et met à jour git_snapshot.json avec le nouveau commit de production.',
      command: `${AUTOSYNC_COMMAND}; git -C "${project.pilotage_path}" status -sb`,
    });
  }

  return {
    mode: 'three-columns',
    defaultStepId: 'val-promote',
    columns: [
      {
        key: 'dev',
        label: 'dev',
        groups: [
          {
            id: 'dev-daily',
            title: 'Travail quotidien',
            steps: [
              {
                id: 'dev-checkout',
                label: '1. Revenir travailler sur dev',
                description: 'Rebascule votre dossier local sur dev pour les prochains développements (sans modifier le code).',
                command: `$r="${r}"; git -C $r checkout dev; git -C $r status -sb`,
              },
              {
                id: 'dev-sync',
                label: '2. Sauvegarder (sync_code.bat)',
                description: 'Envoie vos commits locaux de dev sur GitHub.',
                command: buildSyncCodeCommand(r),
              },
            ],
          },
        ],
      },
      {
        key: 'validation',
        label: 'validation',
        groups: [
          {
            id: 'val-recette',
            title: 'Préparer & lancer la recette',
            steps: validationSteps,
          },
        ],
      },
      {
        key: 'master',
        label: 'master',
        groups: [
          {
            id: 'master-prod',
            title: 'Mettre en production',
            steps: masterProdSteps,
          },
          {
            id: 'master-emergency',
            title: 'Urgence production',
            steps: [
              {
                id: 'master-revert',
                label: '1. Annuler la dernière prod (revert)',
                description: 'Crée un commit sur master qui annule proprement le dernier déploiement défectueux pour remettre en ligne la version stable précédente.',
                command: `$r="${r}"; git -C $r checkout master; git -C $r revert --no-edit ${masterHead}; git -C $r push origin master; git -C $r checkout dev`,
              },
            ],
          },
        ],
      },
    ],
  };
}

/** Commande PowerShell de recette locale pour le tiroir de branche. */
export function buildBranchRecetteCommand(project: Project, branch: string): string {
  const port = extractLocalPort(project.url_validation) ?? DEFAULT_BASE_PORT;
  return `git -C "${project.local_path}" checkout ${branch}; Set-Location "${project.local_path}"; npm run dev -- --port ${port} --strictPort`;
}

/** Commande PowerShell de promotion pour le tiroir de branche, ou `null` sur `master`. */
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

/** Commande PowerShell de rollback non destructif (`git revert`) pour le tiroir de branche. */
export function buildBranchRollbackCommand(project: Project, branch: string, headShortHash: string | null): string | null {
  if (!headShortHash) return null;
  const r = project.local_path;
  if (branch === 'master') {
    return `$r="${r}"; git -C $r checkout master; git -C $r revert --no-edit ${headShortHash}; git -C $r push origin master; git -C $r checkout dev`;
  }
  return `$r="${r}"; git -C $r checkout ${branch}; git -C $r revert --no-edit ${headShortHash}; git -C $r status -sb`;
}
