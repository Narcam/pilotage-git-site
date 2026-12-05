import {
  GateSchema,
  type Gate,
  type HumanRecette,
  type ValidatorVerdict,
} from './schemas';

export interface CreateGateInput {
  project_id: string;
  from_branch: 'dev' | 'validation';
  to_branch: 'validation' | 'master';
  phase: string;
  commit_hash: string;
  tag?: string | null;
  validator_verdict: ValidatorVerdict;
  human_recette: HumanRecette;
  notes?: string;
  linked_ticket_ids?: string[];
}

/** Calcule le prochain identifiant séquentiel `G-XX` à partir des passages existants. */
export function nextGateId(gates: readonly Gate[]): string {
  const max = gates.reduce((acc, gate) => {
    const match = /^G-(\d+)$/i.exec(gate.id);
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `G-${String(max + 1).padStart(2, '0')}`;
}

/** Crée un passage validé par `GateSchema`. */
export function createGate(input: CreateGateInput, existing: readonly Gate[], nowIso: string): Gate {
  const tag = input.tag?.trim() || null;
  return GateSchema.parse({
    id: nextGateId(existing),
    project_id: input.project_id,
    from_branch: input.from_branch,
    to_branch: input.to_branch,
    phase: input.phase.trim(),
    commit_hash: input.commit_hash.trim(),
    tag,
    validator_verdict: input.validator_verdict,
    human_recette: input.human_recette,
    notes: (input.notes ?? '').trim(),
    linked_ticket_ids: input.linked_ticket_ids ?? [],
    archived: false,
    created_at: nowIso,
    updated_at: nowIso,
  });
}

/** Passages non archivés d'un projet, triés du plus récent au plus ancien. */
export function getProjectGates(gates: readonly Gate[], projectId: string): Gate[] {
  return gates
    .filter((gate) => !gate.archived && gate.project_id === projectId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Classe de badge sémantique pour un verdict validateur ou une recette humaine. */
export function verdictBadgeClass(value: ValidatorVerdict | HumanRecette): string {
  if (value === 'GO' || value === 'VALIDE') return 'badge--master';
  if (value === 'NO-GO' || value === 'REFUSE') return 'badge--alert';
  return 'badge--val';
}

export type JournalVerdictFilter = 'all' | 'GO' | 'NO-GO' | 'pending_recette';

export interface JournalFiltersState {
  verdict: JournalVerdictFilter;
  projectId: string;
  showArchived: boolean;
}

/**
 * Filtre les passages pour l'écran Journal (verdict, projet, archivés)
 * puis trie par date décroissante.
 */
export function filterJournalGates(gates: readonly Gate[], filters: JournalFiltersState): Gate[] {
  return gates
    .filter((gate) => {
      if (!filters.showArchived && gate.archived) return false;
      if (filters.projectId !== 'all' && gate.project_id !== filters.projectId) return false;
      if (filters.verdict === 'GO' && gate.validator_verdict !== 'GO') return false;
      if (filters.verdict === 'NO-GO' && gate.validator_verdict !== 'NO-GO') return false;
      if (filters.verdict === 'pending_recette' && gate.human_recette !== 'EN_ATTENTE') return false;
      return true;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/**
 * Retourne le dernier passage pertinent pour un couple `(projectId, branch)` :
 * priorité aux passages entrants (`to_branch === branch`), sinon sortants (`from_branch === branch`).
 */
export function getLatestBranchGate(gates: readonly Gate[], projectId: string, branch: string): Gate | null {
  const projectGates = getProjectGates(gates, projectId);
  const incoming = projectGates.find((gate) => gate.to_branch === branch);
  if (incoming) return incoming;
  return projectGates.find((gate) => gate.from_branch === branch) ?? null;
}
