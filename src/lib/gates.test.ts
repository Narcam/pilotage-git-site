import { describe, expect, it } from 'vitest';
import { FIXTURE_GATES_FILE } from './fixtureData';
import { createGate, filterJournalGates, getLatestBranchGate, getProjectGates, nextGateId, verdictBadgeClass } from './gates';

describe('gates', () => {
  const existing = FIXTURE_GATES_FILE.gates;

  it('génère le prochain identifiant séquentiel et crée un passage valide', () => {
    expect(nextGateId(existing)).toBe('G-05');
    const created = createGate(
      {
        project_id: 'pilotage-git-site',
        from_branch: 'dev',
        to_branch: 'validation',
        phase: 'P2',
        commit_hash: '71c4a09',
        tag: 'v0.2',
        validator_verdict: 'GO',
        human_recette: 'VALIDE',
        notes: 'Passage P2 validé',
        linked_ticket_ids: ['T-017'],
      },
      existing,
      '2026-11-29T12:00:00Z',
    );
    expect(created.id).toBe('G-05');
    expect(created.tag).toBe('v0.2');
    expect(created.linked_ticket_ids).toEqual(['T-017']);
  });

  it('trie les passages d’un projet du plus récent au plus ancien et résout le dernier verdict par branche', () => {
    const atelierGates = getProjectGates(existing, 'atelier-chasse-brume');
    expect(atelierGates.map((g) => g.id)).toEqual(['G-04', 'G-03', 'G-02']);

    expect(getLatestBranchGate(existing, 'atelier-chasse-brume', 'validation')?.id).toBe('G-04');
    expect(getLatestBranchGate(existing, 'atelier-chasse-brume', 'master')?.id).toBe('G-02');
    expect(getLatestBranchGate(existing, 'atelier-chasse-brume', 'dev')?.id).toBe('G-04');
    expect(getLatestBranchGate(existing, 'pilotage-videos-site', 'dev')).toBeNull();
  });

  it('associe la classe de badge sémantique attendue à chaque verdict', () => {
    expect(verdictBadgeClass('GO')).toBe('badge--master');
    expect(verdictBadgeClass('VALIDE')).toBe('badge--master');
    expect(verdictBadgeClass('NO-GO')).toBe('badge--alert');
    expect(verdictBadgeClass('REFUSE')).toBe('badge--alert');
    expect(verdictBadgeClass('EN_ATTENTE')).toBe('badge--val');
  });

  it('filtre le Journal par verdict, projet et état archivé en ordre décroissant', () => {
    const withArchived = [{ ...existing[0]!, id: 'G-99', archived: true }, ...existing];
    expect(
      filterJournalGates(withArchived, { verdict: 'all', projectId: 'all', showArchived: false }).map((g) => g.id),
    ).toEqual(['G-04', 'G-01', 'G-03', 'G-02']);

    expect(
      filterJournalGates(withArchived, { verdict: 'all', projectId: 'all', showArchived: true }).map((g) => g.id),
    ).toEqual(['G-99', 'G-04', 'G-01', 'G-03', 'G-02']);

    expect(
      filterJournalGates(withArchived, { verdict: 'NO-GO', projectId: 'all', showArchived: false }).map((g) => g.id),
    ).toEqual(['G-03']);

    expect(
      filterJournalGates(withArchived, { verdict: 'pending_recette', projectId: 'atelier-chasse-brume', showArchived: false }).map((g) => g.id),
    ).toEqual(['G-04']);
  });
});
