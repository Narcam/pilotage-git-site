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

describe('commands (scénarios PowerShell Windows autonomes, zéro &&)', () => {
  const atelier = FIXTURE_PROJECTS_FILE.projects[0]!;
  const mono = FIXTURE_PROJECTS_FILE.projects[3]!;
  const snapshot = buildFixtureSnapshot();

  it('construit les 4 scénarios PowerShell chronologiques pour une app 3 branches', () => {
    const repo = snapshot.repositories.find((r) => r.project_id === atelier.id);
    const scenarios = buildProjectScenarios(atelier, repo);

    expect(scenarios).toHaveLength(4);
    const allCommands = scenarios.flatMap((s) => s.items.map((i) => i.command));
    for (const cmd of allCommands) {
      expect(cmd).not.toContain('&&');
    }

    expect(scenarios[0]?.items[0]?.command).toBe(buildSyncCodeCommand(atelier.local_path));
    expect(scenarios[1]?.items[0]?.command).toContain(`$r="${atelier.local_path}"`);
    expect(scenarios[1]?.items[1]?.command).toContain('npm run dev -- --port 5173 --strictPort');
    expect(scenarios[1]?.items[2]?.command).toContain(AUTOSYNC_COMMAND);
    expect(scenarios[1]?.items[2]?.command).toContain(atelier.pilotage_path ?? '');
    expect(scenarios[2]?.items[0]?.command).toContain('git -C $r push origin master --tags');
    expect(scenarios[3]?.items[1]?.command).toContain('git -C $r revert --no-edit 1f0c44a');
  });

  it('construit les 2 scénarios PowerShell pour un dépôt mono-branche', () => {
    const scenarios = buildProjectScenarios(mono);
    expect(scenarios).toHaveLength(2);
    expect(scenarios[0]?.items[0]?.command).toContain(AUTOSYNC_COMMAND);
    expect(scenarios[0]?.items[0]?.command).toContain(`git -C "${mono.local_path}" status -sb`);
    expect(scenarios[1]?.items[0]?.command).toContain(`git -C "${mono.local_path}" log -5 --oneline`);
    expect(scenarios[0]?.items[0]?.command).not.toContain('&&');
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
