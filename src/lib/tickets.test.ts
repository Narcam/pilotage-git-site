import { describe, expect, it } from 'vitest';
import {
  FIXTURE_PROJECTS_FILE,
  FIXTURE_STALE_SNAPSHOT_ISO,
  FIXTURE_TICKETS_FILE,
  buildFixtureSnapshot,
} from './fixtureData';
import {
  GENERAL_PROJECT_ID,
  GENERAL_PROJECT_LABEL,
  createTicket,
  filterTickets,
  getRepoRecentCommits,
  getTicketProjectLabel,
  nextTicketId,
  updateTicketInList,
} from './tickets';

describe('tickets', () => {
  const existing = FIXTURE_TICKETS_FILE.tickets;
  const projects = FIXTURE_PROJECTS_FILE.projects;

  it('génère le prochain identifiant séquentiel et crée un ticket valide', () => {
    expect(nextTicketId(existing)).toBe('T-022');
    const created = createTicket(
      { project_id: 'atelier-chasse-brume', title: '  Nouveau correctif ', status: 'a_faire' },
      existing,
      '2026-11-29T10:00:00Z',
    );
    expect(created.id).toBe('T-022');
    expect(created.title).toBe('Nouveau correctif');
    expect(created.status).toBe('a_faire');
    expect(created.archived).toBe(false);
  });

  it('supporte le projet virtuel Général (libellé lisible + filtre catégorie combinable)', () => {
    const generalTicket = createTicket(
      { project_id: GENERAL_PROJECT_ID, title: 'Tâche transverse', status: 'a_faire', type: 'evolution', priority: 'haute' },
      existing,
      '2026-11-29T10:00:00Z',
    );
    expect(generalTicket.project_id).toBe('general');
    expect(getTicketProjectLabel(generalTicket.project_id, projects)).toBe(GENERAL_PROJECT_LABEL);
    expect(getTicketProjectLabel('atelier-chasse-brume', projects)).toBe('Atelier_Chasse_Brume_site');

    const withGeneral = [...existing, generalTicket];
    expect(
      filterTickets(withGeneral, { projectId: 'all', category: 'general', type: 'all', priority: 'all', showArchived: false }, projects).map((t) => t.id),
    ).toEqual([generalTicket.id]);

    expect(
      filterTickets(withGeneral, { projectId: 'all', category: 'mono', type: 'all', priority: 'all', showArchived: false }, projects).map((t) => t.id),
    ).toEqual(['T-019']);

    const appsCritical = filterTickets(
      withGeneral,
      { projectId: 'all', category: 'apps', type: 'bug', priority: 'critique', showArchived: false },
      projects,
    );
    expect(appsCritical.map((t) => t.id)).toEqual(['T-014']);
  });

  it('déplace un ticket de colonne, lie branche/commit et archive logiquement', () => {
    const moved = updateTicketInList(
      existing,
      'T-018',
      { status: 'en_validation', linked_branch: 'validation', linked_commit: 'a3f89e2', archived: true },
      '2026-11-29T11:00:00Z',
    );
    const updated = moved.find((item) => item.id === 'T-018');
    expect(updated?.status).toBe('en_validation');
    expect(updated?.linked_branch).toBe('validation');
    expect(updated?.linked_commit).toBe('a3f89e2');
    expect(updated?.archived).toBe(true);

    const activeOnly = filterTickets(moved, { projectId: 'all', category: 'all', type: 'all', priority: 'all', showArchived: false });
    expect(activeOnly.some((item) => item.id === 'T-018')).toBe(false);

    const withArchived = filterTickets(moved, { projectId: 'all', category: 'all', type: 'all', priority: 'all', showArchived: true });
    expect(withArchived.some((item) => item.id === 'T-018')).toBe(true);
  });

  it('filtre par projet, type et priorité', () => {
    const filtered = filterTickets(existing, {
      projectId: 'atelier-chasse-brume',
      category: 'all',
      type: 'bug',
      priority: 'critique',
      showArchived: false,
    });
    expect(filtered.map((item) => item.id)).toEqual(['T-014']);
  });

  it('retourne jusqu’à 20 derniers commits du dépôt depuis git_snapshot.json même si snapshot > 24 h', () => {
    const staleSnapshot = buildFixtureSnapshot(FIXTURE_STALE_SNAPSHOT_ISO);
    const allCommits = getRepoRecentCommits(staleSnapshot, 'atelier-chasse-brume');
    expect(allCommits).toHaveLength(20);
    expect(allCommits[0]?.short_hash).toBe('e4b91c0');

    const valCommits = getRepoRecentCommits(staleSnapshot, 'atelier-chasse-brume', 'validation');
    expect(valCommits[0]?.short_hash).toBe('a3f89e2');
  });
});
