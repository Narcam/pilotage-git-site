import { describe, expect, it } from 'vitest';
import {
  AUTOSYNC_COMMAND,
  buildBranchPromotionCommand,
  buildBranchRecetteCommand,
  buildBranchRollbackCommand,
  buildDiagnosticCommands,
  buildProjectScenarios,
  buildSyncCodeCommand,
} from './commands';
import { FIXTURE_PROJECTS_FILE, buildFixtureSnapshot } from './fixtureData';

describe('commands (scénarios PowerShell Windows, zéro &&)', () => {
  const atelier = FIXTURE_PROJECTS_FILE.projects[0]!;
  const mono = FIXTURE_PROJECTS_FILE.projects[3]!;
  const snapshot = buildFixtureSnapshot();

  it('construit les 3 colonnes PowerShell chronologiques pour une app 3 branches', () => {
    const repo = snapshot.repositories.find((r) => r.project_id === atelier.id);
    const model = buildProjectScenarios(atelier, repo);

    expect(model.mode).toBe('three-columns');
    if (model.mode !== 'three-columns') return;

    expect(model.defaultStepId).toBe('val-promote');
    expect(model.columns.map((c) => c.key)).toEqual(['dev', 'validation', 'master']);

    const allSteps = model.columns.flatMap((c) => c.groups.flatMap((g) => g.steps));
    for (const step of allSteps) {
      expect(step.command).not.toContain('&&');
      expect(step.label.toLowerCase()).not.toContain('autonome');
      expect(step.description.toLowerCase()).not.toContain('autonome');
    }

    const [devCol, valCol, masterCol] = model.columns;

    expect(devCol.groups[0]?.title).toBe('Travail quotidien');
    expect(devCol.groups[0]?.steps.map((s) => s.label)).toEqual([
      '1. Revenir travailler sur dev',
      '2. Sauvegarder (sync_code.bat)',
    ]);
    expect(devCol.groups[0]?.steps[0]?.command).toBe(
      `$r="${atelier.local_path}"; git -C $r checkout dev; git -C $r status -sb`,
    );
    expect(devCol.groups[0]?.steps[1]?.command).toBe(buildSyncCodeCommand(atelier.local_path));

    expect(valCol.groups[0]?.title).toBe('Préparer & lancer la recette');
    expect(valCol.groups[0]?.steps.map((s) => s.label)).toEqual([
      '1. Promouvoir dev → validation',
      '2. Synchro Hub & snapshot',
      '3. Lancer serveur (:5173)',
    ]);
    expect(valCol.groups[0]?.steps[0]?.command).toContain(`$r="${atelier.local_path}"`);
    expect(valCol.groups[0]?.steps[1]?.command).toContain(AUTOSYNC_COMMAND);
    expect(valCol.groups[0]?.steps[1]?.command).toContain(atelier.pilotage_path ?? '');
    expect(valCol.groups[0]?.steps[2]?.command).toContain('npm run dev -- --port 5173 --strictPort');

    expect(masterCol.groups.map((g) => g.title)).toEqual(['Mettre en production', 'Urgence production']);
    expect(masterCol.groups[0]?.steps.map((s) => s.label)).toEqual([
      '1. Promouvoir validation → master + tag',
      '2. Synchro Hub & snapshot',
    ]);
    expect(masterCol.groups[0]?.steps[0]?.command).toContain('git -C $r push origin master --tags');
    expect(masterCol.groups[1]?.steps[0]?.label).toBe('1. Annuler la dernière prod (revert)');
    expect(masterCol.groups[1]?.steps[0]?.command).toContain('git -C $r revert --no-edit 1f0c44a');
  });

  it('numérote correctement Lancer serveur en étape 2 quand pilotage_path est absent', () => {
    const withoutPilotage = { ...atelier, pilotage_path: null };
    const model = buildProjectScenarios(withoutPilotage);

    expect(model.mode).toBe('three-columns');
    if (model.mode !== 'three-columns') return;

    const valSteps = model.columns[1].groups[0]?.steps ?? [];
    expect(valSteps.map((s) => s.label)).toEqual([
      '1. Promouvoir dev → validation',
      '2. Lancer serveur (:5173)',
    ]);

    const masterProdSteps = model.columns[2].groups[0]?.steps ?? [];
    expect(masterProdSteps.map((s) => s.label)).toEqual(['1. Promouvoir validation → master + tag']);
  });

  it('construit les 2 étapes PowerShell en ligne unique pour un dépôt mono-branche', () => {
    const model = buildProjectScenarios(mono);
    expect(model.mode).toBe('mono-branch');
    if (model.mode !== 'mono-branch') return;

    expect(model.defaultStepId).toBe('mono-sync');
    expect(model.steps.map((s) => s.label)).toEqual(['1. Synchro Hub & snapshot', '2. Diagnostic rapide']);
    expect(model.steps[0]?.command).toContain(AUTOSYNC_COMMAND);
    expect(model.steps[0]?.command).toContain(`git -C "${mono.local_path}" status -sb`);
    expect(model.steps[1]?.command).toContain(`git -C "${mono.local_path}" log -5 --oneline`);
    expect(model.steps[0]?.command).not.toContain('&&');
  });

  it('construit les commandes par branche pour BranchDrawer sans &&', () => {
    const recette = buildBranchRecetteCommand(atelier, 'validation');
    expect(recette).toContain('--port 5173 --strictPort');
    expect(recette).not.toContain('&&');

    expect(buildBranchPromotionCommand(atelier, 'dev')).toContain('git -C $r merge --ff-only dev');
    expect(buildBranchPromotionCommand(atelier, 'validation')).toContain('git -C $r merge --ff-only validation');
    expect(buildBranchPromotionCommand(atelier, 'master')).toBeNull();

    expect(buildBranchRollbackCommand(atelier, 'master', 'a3f89e2')).toContain('git -C $r revert --no-edit a3f89e2');
    expect(buildBranchRollbackCommand(atelier, 'dev', null)).toBeNull();
  });

  it('construit les commandes de diagnostic autosync en PowerShell', () => {
    expect(buildDiagnosticCommands('D:\\Hub\\Projets')).toEqual([
      'git -C "D:\\Hub\\Projets" status -sb',
      'git -C "D:\\Hub\\Projets" pull --rebase',
    ]);
  });
});
