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

/** Commande de synchronisation Hub + statut local pour un dépôt mono-branche. */
export function buildMonoSyncCommand(localPath: string): string {
  return `${AUTOSYNC_COMMAND}; git -C "${localPath}" status -sb`;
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
          command: buildMonoSyncCommand(project.local_path),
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
  const masterHead = repo?.branches.master?.head?.short_hash ?? '<hash du commit à annuler>';

  const validationSteps: CommandStep[] = [
    {
      id: 'val-commit-push',
      label: '1. Commiter & pousser dev',
      description: 'Enregistre vos dernières modifications locales sur dev et les envoie sur GitHub avant de promouvoir vers validation.',
      command: `$r="${r}"; git -C $r add -A; git -C $r status -sb; git -C $r commit -m "<message de commit à renseigner>"; git -C $r push origin dev`,
    },
    {
      id: 'val-promote',
      label: '2. Promouvoir dev → validation',
      description: 'Met à jour validation en fast-forward depuis dev et pousse sur GitHub.',
      command: `$r="${r}"; git -C $r checkout validation; git -C $r pull --ff-only origin validation; git -C $r merge --ff-only dev; git -C $r push origin validation; git -C $r status -sb`,
    },
  ];

  if (project.pilotage_path) {
    validationSteps.push({
      id: 'val-autosync',
      label: '3. Synchro Hub & snapshot',
      description: 'Synchronise le Hub privé et met à jour git_snapshot.json avec le nouveau commit de validation.',
      command: `${AUTOSYNC_COMMAND}; git -C "${project.pilotage_path}" status -sb`,
    });
  }

  validationSteps.push({
    id: 'val-serve',
    label: project.pilotage_path ? `4. Lancer serveur (:${port})` : `3. Lancer serveur (:${port})`,
    description: `Démarre le serveur local de recette sur le port ${port}.`,
    command: `Set-Location "${r}"; npm run dev -- --port ${port} --strictPort`,
  });

  const masterProdSteps: CommandStep[] = [
    {
      id: 'master-promote',
      label: '1. Promouvoir validation → master + tag',
      description: 'Met à jour master depuis validation, crée le tag de version, pousse sur GitHub puis revient sur dev.',
      command: `$r="${r}"; git -C $r checkout master; git -C $r pull --ff-only origin master; git -C $r merge --ff-only validation; git -C $r tag "<tag de version à renseigner, ex: v1.0>"; git -C $r push origin master --tags; git -C $r checkout dev; git -C $r status -sb`,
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
    defaultStepId: 'val-commit-push',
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
