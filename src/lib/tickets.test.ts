import { describe, expect, it } from 'vitest';
import { FIXTURE_STALE_SNAPSHOT_ISO, FIXTURE_TICKETS_FILE, buildFixtureSnapshot } from './fixtureData';
import { createTicket, filterTickets, getRepoRecentCommits, nextTicketId, updateTicketInList } from './tickets';

describe('tickets', () => {
  const existing = FIXTURE_TICKETS_FILE.tickets;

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

    const activeOnly = filterTickets(moved, { projectId: 'all', type: 'all', priority: 'all', showArchived: false });
    expect(activeOnly.some((item) => item.id === 'T-018')).toBe(false);

    const withArchived = filterTickets(moved, { projectId: 'all', type: 'all', priority: 'all', showArchived: true });
    expect(withArchived.some((item) => item.id === 'T-018')).toBe(true);
  });

  it('filtre par projet, type et priorité', () => {
    const filtered = filterTickets(existing, {
      projectId: 'atelier-chasse-brume',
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
