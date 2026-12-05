import {
  TicketSchema,
  type CommitSummary,
  type GitSnapshot,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from './schemas';

export const TICKET_STATUSES: readonly { id: TicketStatus; label: string }[] = [
  { id: 'a_faire', label: 'À faire' },
  { id: 'en_cours', label: 'En cours' },
  { id: 'en_validation', label: 'En validation' },
  { id: 'termine', label: 'Terminé' },
];

export const TICKET_TYPE_LABELS: Record<TicketType, string> = {
  bug: 'Bug',
  evolution: 'Évolution',
  dette: 'Dette',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  critique: 'Critique',
  haute: 'Haute',
  normale: 'Normale',
  basse: 'Basse',
};

export interface TicketFilters {
  projectId: string;
  type: TicketType | 'all';
  priority: TicketPriority | 'all';
  showArchived: boolean;
}

export interface CreateTicketInput {
  project_id: string;
  title: string;
  description?: string;
  type?: TicketType;
  priority?: TicketPriority;
  status: TicketStatus;
  linked_branch?: string | null;
  linked_commit?: string | null;
}

/** Calcule le prochain identifiant séquentiel `T-XXX` à partir des tickets existants. */
export function nextTicketId(tickets: readonly Ticket[]): string {
  const max = tickets.reduce((acc, ticket) => {
    const match = /^T-(\d+)$/i.exec(ticket.id);
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `T-${String(max + 1).padStart(3, '0')}`;
}

/** Crée un ticket validé par `TicketSchema`. */
export function createTicket(input: CreateTicketInput, existing: readonly Ticket[], nowIso: string): Ticket {
  return TicketSchema.parse({
    id: nextTicketId(existing),
    project_id: input.project_id,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    type: input.type ?? 'evolution',
    priority: input.priority ?? 'normale',
    status: input.status,
    linked_branch: input.linked_branch ?? null,
    linked_commit: input.linked_commit ?? null,
    archived: false,
    created_at: nowIso,
    updated_at: nowIso,
  });
}

/** Met à jour un ticket dans la liste (validation Zod stricte + horodatage `updated_at`). */
export function updateTicketInList(
  tickets: readonly Ticket[],
  id: string,
  patch: Partial<Omit<Ticket, 'id' | 'created_at'>>,
  nowIso: string,
): Ticket[] {
  return tickets.map((ticket) =>
    ticket.id === id ? TicketSchema.parse({ ...ticket, ...patch, updated_at: nowIso }) : ticket,
  );
}

/** Filtre les tickets par projet, type, priorité et état d'archivage. */
export function filterTickets(tickets: readonly Ticket[], filters: TicketFilters): Ticket[] {
  return tickets.filter((ticket) => {
    if (!filters.showArchived && ticket.archived) return false;
    if (filters.projectId !== 'all' && ticket.project_id !== filters.projectId) return false;
    if (filters.type !== 'all' && ticket.type !== filters.type) return false;
    if (filters.priority !== 'all' && ticket.priority !== filters.priority) return false;
    return true;
  });
}

/**
 * Retourne jusqu'à 20 derniers commits uniques d'un dépôt depuis `git_snapshot.json`
 * (fonctionne 100 % hors-ligne même si le snapshot date de plus de 24 h).
 */
export function getRepoRecentCommits(
  snapshot: GitSnapshot | null,
  projectId: string,
  branch?: string | null,
): CommitSummary[] {
  const repo = snapshot?.repositories.find((item) => item.project_id === projectId);
  if (!repo) return [];

  const pool: CommitSummary[] = [];
  const pushBranch = (name: string) => {
    const info = repo.branches[name];
    if (!info) return;
    if (info.head) pool.push(info.head);
    pool.push(...info.recent_commits);
  };

  if (branch && repo.branches[branch]) {
    pushBranch(branch);
  } else {
    for (const name of Object.keys(repo.branches)) pushBranch(name);
  }

  const seen = new Set<string>();
  const unique: CommitSummary[] = [];
  for (const commit of pool) {
    if (seen.has(commit.short_hash)) continue;
    seen.add(commit.short_hash);
    unique.push(commit);
    if (unique.length >= 20) break;
  }
  return unique;
}
