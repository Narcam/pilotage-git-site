import { describe, expect, it } from 'vitest';
import { FIXTURE_PROJECTS_FILE } from './fixtureData';
import {
  isValidWindowsPath,
  parseProjectConfigJson,
  slugifyProjectId,
  validateDraft,
  type ProjectDraft,
} from './projectDraft';

const base: ProjectDraft = {
  name: 'Nouvelle_App_Test_site',
  type: 'app-3-branches',
  localPath: 'D:\\Antigravity\\Nouvelle_App_Test_site',
  pilotagePath: 'D:\\Antigravity_Hub\\Nouvelle_App_Test',
  urlValidation: 'http://localhost:5176',
  urlProd: 'https://narcam.github.io/nouvelle-app-test/',
  dataPath: '',
};
const existing = FIXTURE_PROJECTS_FILE.projects;

describe('projectDraft', () => {
  it('slugifie sans accents ni séparateurs en bord', () => {
    expect(slugifyProjectId('  Éclat_Projet Été! ')).toBe('eclat-projet-ete');
  });

  it('construit un projet valide avec data_path null par défaut', () => {
    const result = validateDraft(base, existing);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project.id).toBe('nouvelle-app-test-site');
      expect(result.project.pilotage_path).toBe('D:\\Antigravity_Hub\\Nouvelle_App_Test');
      expect(result.project.url_prod).toBe('https://narcam.github.io/nouvelle-app-test/');
      expect(result.project.data_path).toBeNull();
      expect(result.project.branches).toEqual(['dev', 'validation', 'master']);
    }
  });

  it('renseigne data_path et gère le type mono-branche', () => {
    const result = validateDraft({ ...base, type: 'mono-branche', dataPath: ' H:\\Données ' }, existing);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project.data_path).toBe('H:\\Données');
      expect(result.project.pilotage_path).toBeNull();
      expect(result.project.branches).toEqual(['master']);
      expect(result.project.url_validation).toBeNull();
      expect(result.project.url_prod).toBeNull();
    }
  });

  it('valide les formats de chemins Windows et bloque les valeurs arbitraires', () => {
    expect(isValidWindowsPath('D:\\Antigravity\\Mon_Site')).toBe(true);
    expect(isValidWindowsPath('D:/Antigravity/Mon_Site')).toBe(true);
    expect(isValidWindowsPath('%USERPROFILE%\\.gemini\\config')).toBe(true);
    expect(isValidWindowsPath('toto')).toBe(false);
    expect(isValidWindowsPath('/home/user/repo')).toBe(false);

    expect(validateDraft({ ...base, localPath: 'toto' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, pilotagePath: 'toto' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, dataPath: 'toto' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, urlProd: 'ftp://prod' }, existing).ok).toBe(false);
  });

  it('refuse nom vide, chemin vide, URL invalide et doublon', () => {
    expect(validateDraft({ ...base, name: ' ' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, localPath: '' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, urlValidation: 'ftp://x' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, name: 'Pilotage_Git_site' }, existing).ok).toBe(false);
  });

  it('parse un fichier .agents/project_config.json pour pré-remplir les champs', () => {
    const ok = parseProjectConfigJson(
      JSON.stringify({
        project_name: 'Mon_App_site',
        code_root: 'D:\\Antigravity\\Mon_App_site',
        pilotage_root: 'D:\\Antigravity_Hub\\Mon_App',
        data_root: 'H:\\Mon Drive\\IA\\Mon_App\\Données',
        dev_port: 5178,
      }),
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.patch.name).toBe('Mon_App_site');
      expect(ok.patch.localPath).toBe('D:\\Antigravity\\Mon_App_site');
      expect(ok.patch.pilotagePath).toBe('D:\\Antigravity_Hub\\Mon_App');
      expect(ok.patch.dataPath).toBe('H:\\Mon Drive\\IA\\Mon_App\\Données');
      expect(ok.patch.urlValidation).toBe('http://localhost:5178');
    }

    expect(parseProjectConfigJson('{bad json').ok).toBe(false);
    expect(parseProjectConfigJson('{}').ok).toBe(false);
  });
});
