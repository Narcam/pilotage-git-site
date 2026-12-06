import { describe, expect, it } from 'vitest';
import {
  FIXTURE_PROJECTS_FILE,
  FIXTURE_STALE_SNAPSHOT_ISO,
  FIXTURE_TICKETS_FILE,
  buildFixtureSnapshot,
} from './fixtureData';
import { TicketSchema } from './schemas';
import {
  GENERAL_PROJECT_ID,
  GENERAL_PROJECT_LABEL,
  TICKET_STATUSES,
  createTicket,
  filterTickets,
  getRepoRecentCommits,
  getTicketProjectLabel,
  nextTicketId,
  reorderTickets,
  sortColumnTickets,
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

  it('place la colonne En attente entre À faire et En cours', () => {
    expect(TICKET_STATUSES.map((s) => s.id)).toEqual([
      'a_faire',
      'en_attente',
      'en_cours',
      'en_validation',
      'termine',
    ]);
    expect(TICKET_STATUSES[1]?.label).toBe('En attente');
  });

  it('trie chronologiquement par created_at lorsque order est null et respecte order si défini', () => {
    const t1 = TicketSchema.parse({
      id: 'T-201',
      project_id: 'pilotage-git-site',
      title: 'Plus ancien',
      type: 'evolution',
      priority: 'normale',
      status: 'a_faire',
      created_at: '2026-11-28T08:00:00Z',
      updated_at: '2026-11-28T08:00:00Z',
    });
    const t2 = TicketSchema.parse({
      id: 'T-202',
      project_id: 'pilotage-git-site',
      title: 'Plus récent',
      type: 'evolution',
      priority: 'normale',
      status: 'a_faire',
      created_at: '2026-11-28T10:00:00Z',
      updated_at: '2026-11-28T10:00:00Z',
    });
    expect(sortColumnTickets([t2, t1]).map((t) => t.id)).toEqual(['T-201', 'T-202']);

    const ordered = reorderTickets([t1, t2], 'T-202', 'a_faire', 0, '2026-11-29T09:00:00Z');
    expect(sortColumnTickets(ordered).map((t) => t.id)).toEqual(['T-202', 'T-201']);
    expect(ordered.find((t) => t.id === 'T-202')?.order).toBe(0);
    expect(ordered.find((t) => t.id === 'T-201')?.order).toBe(1);
    expect(ordered.find((t) => t.id === 'T-202')?.updated_at).toBe('2026-11-29T09:00:00Z');
  });

  it('réordonne inter-colonnes (y compris vers En attente) et normalise les deux colonnes', () => {
    const reordered = reorderTickets(existing, 'T-019', 'en_attente', 0, '2026-11-29T12:00:00Z');
    const moved = reordered.find((t) => t.id === 'T-019');
    expect(moved?.status).toBe('en_attente');
    expect(moved?.order).toBe(0);
    expect(moved?.updated_at).toBe('2026-11-29T12:00:00Z');

    const remainingTodo = sortColumnTickets(reordered.filter((t) => t.status === 'a_faire'));
    expect(remainingTodo.map((t) => [t.id, t.order])).toEqual([['T-018', 0]]);

    const movedToInProgress = reorderTickets(reordered, 'T-019', 'en_cours', 0, '2026-11-29T12:05:00Z');
    const inProgress = sortColumnTickets(movedToInProgress.filter((t) => t.status === 'en_cours'));
    expect(inProgress.map((t) => [t.id, t.order])).toEqual([
      ['T-019', 0],
      ['T-016', 1],
      ['T-017', 2],
    ]);
  });
});
