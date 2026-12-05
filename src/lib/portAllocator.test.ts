import { describe, expect, it } from 'vitest';
import {
  buildDefaultValidationUrl,
  buildValidationCommand,
  extractLocalPort,
  findPortCollision,
  getNextFreePort,
} from './portAllocator';
import type { Project } from './schemas';

const sampleProjects: Project[] = [
  {
    id: 'atelier-chasse-brume',
    name: 'Atelier_Chasse_Brume_site',
    type: 'app-3-branches',
    local_path: 'D:\\Antigravity\\Atelier_Chasse_Brume_site',
    pilotage_path: 'D:\\Antigravity_Hub\\Le_Chasse_Brume\\Projets\\Chasse Brume - Atelier',
    data_path: 'H:\\Mon Drive\\IA\\Le Chasse Brume\\Atelier_Drive\\Données',
    branches: ['dev', 'validation', 'master'],
    url_validation: 'http://localhost:5173',
    url_prod: null,
    autosync: false,
    archived: false,
  },
  {
    id: 'pilotage-git-site',
    name: 'Pilotage_Git_site',
    type: 'app-3-branches',
    local_path: 'D:\\Antigravity\\Pilotage_Git_site',
    pilotage_path: 'D:\\Antigravity_Hub\\Pilotage_Git',
    data_path: 'H:\\Mon Drive\\IA\\Pilotage Git\\Données',
    branches: ['dev', 'validation', 'master'],
    url_validation: 'http://localhost:5174',
    url_prod: 'https://narcam.github.io/pilotage-git-site/',
    autosync: false,
    archived: false,
  },
  {
    id: 'pilotage-videos-site',
    name: 'Pilotage_Videos_site',
    type: 'app-3-branches',
    local_path: 'D:\\Antigravity\\Pilotage_Videos_site',
    pilotage_path: 'D:\\Antigravity_Hub\\Pilotage_Videos',
    data_path: 'H:\\Mon Drive\\IA\\Pilotage Vidéos\\Données',
    branches: ['dev', 'validation', 'master'],
    url_validation: 'http://localhost:5175',
    url_prod: null,
    autosync: false,
    archived: false,
  },
  {
    id: 'ancien-projet-archive',
    name: 'Ancien_Projet',
    type: 'app-3-branches',
    local_path: 'D:\\Antigravity\\Ancien_Projet',
    pilotage_path: null,
    data_path: null,
    branches: ['dev', 'validation', 'master'],
    url_validation: 'http://localhost:5176',
    url_prod: null,
    autosync: false,
    archived: true,
  },
];

describe('portAllocator', () => {
  it('extrait correctement un port localhost ou 127.0.0.1', () => {
    expect(extractLocalPort('http://localhost:5173')).toBe(5173);
    expect(extractLocalPort('http://127.0.0.1:5174/#/projet/test')).toBe(5174);
    expect(extractLocalPort('https://narcam.github.io/pilotage-git-site/')).toBeNull();
    expect(extractLocalPort(null)).toBeNull();
    expect(extractLocalPort('pas-une-url')).toBeNull();
  });

  it('retourne le premier port libre (5176) en ignorant les projets archivés', () => {
    expect(getNextFreePort(sampleProjects)).toBe(5176);
    expect(buildDefaultValidationUrl(sampleProjects)).toBe('http://localhost:5176');
  });

  it('détecte les collisions sur 5173/5174/5175 et exclut le projet en cours d édition', () => {
    const c5173 = findPortCollision('http://localhost:5173', sampleProjects);
    expect(c5173?.port).toBe(5173);
    expect(c5173?.conflictingProject.id).toBe('atelier-chasse-brume');

    const c5174 = findPortCollision('http://localhost:5174', sampleProjects);
    expect(c5174?.port).toBe(5174);
    expect(c5174?.conflictingProject.id).toBe('pilotage-git-site');

    const c5175 = findPortCollision('http://localhost:5175', sampleProjects);
    expect(c5175?.port).toBe(5175);
    expect(c5175?.conflictingProject.id).toBe('pilotage-videos-site');

    expect(findPortCollision('http://localhost:5173', sampleProjects, 'atelier-chasse-brume')).toBeNull();
    expect(findPortCollision('http://localhost:5176', sampleProjects)).toBeNull();
  });

  it('formate la commande de recette avec --strictPort', () => {
    expect(buildValidationCommand('http://localhost:5174')).toBe(
      'git checkout validation && npm run dev -- --port 5174 --strictPort',
    );
    expect(buildValidationCommand(null)).toBe(
      'git checkout validation && npm run dev -- --port 5173 --strictPort',
    );
  });
});
