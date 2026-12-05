import { describe, expect, it } from 'vitest';
import {
  buildDiagnosticCommands,
  buildPromotionCommand,
  buildRecetteCommand,
  buildRollbackCommand,
} from './commands';

describe('commands (lecture seule : texte à copier uniquement)', () => {
  it('verrouille le port avec --strictPort', () => {
    expect(buildRecetteCommand('validation', 'http://localhost:5173')).toBe(
      'git checkout validation && npm run dev -- --port 5173 --strictPort',
    );
    expect(buildRecetteCommand('dev', 'http://localhost:5176')).toBe(
      'git checkout dev && npm run dev -- --port 5176 --strictPort',
    );
  });

  it('construit promotion et rollback', () => {
    expect(buildPromotionCommand('dev')).toContain('git merge --no-ff dev');
    expect(buildPromotionCommand('validation')).toContain('git checkout master');
    expect(buildPromotionCommand('master')).toBeNull();
    expect(buildRollbackCommand('a3f89e2')).toBe('git revert a3f89e2 --no-edit');
    expect(buildRollbackCommand(null)).toBeNull();
  });

  it('construit les commandes de diagnostic autosync', () => {
    expect(buildDiagnosticCommands('D:\\Hub\\Projets')).toEqual([
      'git -C "D:\\Hub\\Projets" status',
      'git -C "D:\\Hub\\Projets" pull --rebase origin master',
    ]);
  });
});
