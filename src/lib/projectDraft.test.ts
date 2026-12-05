import { describe, expect, it } from 'vitest';
import { FIXTURE_PROJECTS_FILE } from './fixtureData';
import { slugifyProjectId, validateDraft, type ProjectDraft } from './projectDraft';

const base: ProjectDraft = {
  name: 'Nouvelle_App_Test_site',
  type: 'app-3-branches',
  localPath: 'D:\\Antigravity\\Nouvelle_App_Test_site',
  urlValidation: 'http://localhost:5176',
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
      expect(result.project.data_path).toBeNull();
      expect(result.project.branches).toEqual(['dev', 'validation', 'master']);
    }
  });

  it('renseigne data_path et gère le type mono-branche', () => {
    const result = validateDraft({ ...base, type: 'mono-branche', dataPath: ' H:\\Données ' }, existing);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project.data_path).toBe('H:\\Données');
      expect(result.project.branches).toEqual(['master']);
      expect(result.project.url_validation).toBeNull();
    }
  });

  it('refuse nom vide, chemin vide, URL invalide et doublon', () => {
    expect(validateDraft({ ...base, name: ' ' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, localPath: '' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, urlValidation: 'ftp://x' }, existing).ok).toBe(false);
    expect(validateDraft({ ...base, name: 'Pilotage_Git_site' }, existing).ok).toBe(false);
  });
});
