import {
  TicketSchema,
  type CommitSummary,
  type GitSnapshot,
  type Project,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from './schemas';

export const GENERAL_PROJECT_ID = 'general';
export const GENERAL_PROJECT_LABEL = 'Général';

export type TicketCategoryFilter = 'all' | 'general' | 'apps' | 'mono';

export const TICKET_STATUSES: readonly { id: TicketStatus; label: string }[] = [
  { id: 'a_faire', label: 'À faire' },
  { id: 'en_attente', label: 'En attente' },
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
  category: TicketCategoryFilter;
  type: TicketType | 'all';
  priority: TicketPriority | 'all';
  showArchived: boolean;
}

/** Retourne le libellé lisible d'un projet (gère le projet virtuel `general`). */
export function getTicketProjectLabel(projectId: string, projects: readonly Project[]): string {
  if (projectId === GENERAL_PROJECT_ID) return GENERAL_PROJECT_LABEL;
  return projects.find((item) => item.id === projectId)?.name ?? projectId;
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

function compareCreatedAt(a: Ticket, b: Ticket): number {
  const timeA = Date.parse(a.created_at);
  const timeB = Date.parse(b.created_at);
  if (Number.isFinite(timeA) && Number.isFinite(timeB) && timeA !== timeB) {
    return timeA - timeB;
  }
  const strCmp = a.created_at.localeCompare(b.created_at);
  return strCmp !== 0 ? strCmp : a.id.localeCompare(b.id);
}

/** Trie les tickets d'une colonne : `order` numérique d'abord, puis ordre chronologique (`created_at`). */
export function sortColumnTickets(tickets: readonly Ticket[]): Ticket[] {
  return [...tickets].sort((a, b) => {
    if (a.order !== null && b.order !== null && a.order !== b.order) {
      return a.order - b.order;
    }
    if (a.order !== null && b.order === null) return -1;
    if (a.order === null && b.order !== null) return 1;
    return compareCreatedAt(a, b);
  });
}

function normalizeColumnOrder(
  columnTickets: readonly Ticket[],
  movingId: string,
  nowIso: string,
): Map<string, Ticket> {
  const result = new Map<string, Ticket>();
  columnTickets.forEach((ticket, index) => {
    const changed = ticket.id === movingId || ticket.order !== index;
    result.set(
      ticket.id,
      changed ? TicketSchema.parse({ ...ticket, order: index, updated_at: nowIso }) : ticket,
    );
  });
  return result;
}

/**
 * Déplace un ticket vers `targetStatus` à la position `targetIndex` et normalise `order` (`0, 1, 2, …`)
 * dans la ou les colonnes impactées, en mettant à jour `updated_at`.
 */
export function reorderTickets(
  tickets: readonly Ticket[],
  ticketId: string,
  targetStatus: TicketStatus,
  targetIndex: number,
  nowIso: string,
): Ticket[] {
  const moving = tickets.find((ticket) => ticket.id === ticketId);
  if (!moving) return [...tickets];

  const sourceStatus = moving.status;
  const targetCol = sortColumnTickets(
    tickets.filter((ticket) => ticket.status === targetStatus && ticket.id !== ticketId),
  );
  const clampedIndex = Math.max(0, Math.min(targetIndex, targetCol.length));
  const movedTicket = TicketSchema.parse({
    ...moving,
    status: targetStatus,
    updated_at: nowIso,
  });
  targetCol.splice(clampedIndex, 0, movedTicket);

  const updates = normalizeColumnOrder(targetCol, ticketId, nowIso);
  if (sourceStatus !== targetStatus) {
    const sourceCol = sortColumnTickets(
      tickets.filter((ticket) => ticket.status === sourceStatus && ticket.id !== ticketId),
    );
    for (const [id, updated] of normalizeColumnOrder(sourceCol, ticketId, nowIso)) {
      updates.set(id, updated);
    }
  }

  return tickets.map((ticket) => updates.get(ticket.id) ?? ticket);
}

/** Filtre les tickets par projet, catégorie, type, priorité et état d'archivage. */
export function filterTickets(
  tickets: readonly Ticket[],
  filters: TicketFilters,
  projects: readonly Project[] = [],
): Ticket[] {
  return tickets.filter((ticket) => {
    if (!filters.showArchived && ticket.archived) return false;
    if (filters.projectId !== 'all' && ticket.project_id !== filters.projectId) return false;
    if (filters.category === 'general' && ticket.project_id !== GENERAL_PROJECT_ID) return false;
    if (filters.category === 'apps') {
      const match = projects.find((p) => p.id === ticket.project_id);
      if (!match || match.type !== 'app-3-branches') return false;
    }
    if (filters.category === 'mono') {
      const match = projects.find((p) => p.id === ticket.project_id);
      if (!match || match.type !== 'mono-branche') return false;
    }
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
