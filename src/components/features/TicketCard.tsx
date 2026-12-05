import type { Project, Ticket, TicketPriority, TicketStatus, TicketType } from '../../lib/schemas';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUSES,
  TICKET_TYPE_LABELS,
  getTicketProjectLabel,
} from '../../lib/tickets';

const PRIORITY_BADGE: Record<TicketPriority, string> = {
  critique: 'badge--alert',
  haute: 'badge--val',
  normale: 'badge--link',
  basse: 'badge--neutral',
};

const TYPE_BADGE: Record<TicketType, string> = {
  bug: 'badge--alert',
  evolution: 'badge--dev',
  dette: 'badge--neutral',
};

interface TicketCardProps {
  ticket: Ticket;
  projects: readonly Project[];
  onOpen: (ticketId: string) => void;
  onMove: (ticketId: string, nextStatus: TicketStatus) => Promise<void>;
}

/** Carte ticket Kanban (drag-and-drop + sélecteur de colonne accessible + libellé projet/Général). */
export function TicketCard({ ticket, projects, onOpen, onMove }: TicketCardProps) {
  return (
    <article
      className="ticket-card"
      draggable
      onDragStart={(event) => event.dataTransfer.setData('text/plain', ticket.id)}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="badge badge--link mono">{ticket.id}</span>
        <div className="flex items-center gap-1">
          <span className={`badge ${TYPE_BADGE[ticket.type]}`}>{TICKET_TYPE_LABELS[ticket.type]}</span>
          <span className={`badge ${PRIORITY_BADGE[ticket.priority]}`}>
            {TICKET_PRIORITY_LABELS[ticket.priority]}
          </span>
        </div>
      </div>

      <button type="button" className="ticket-title-btn" onClick={() => onOpen(ticket.id)}>
        {ticket.title}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="banner-sub truncate">{getTicketProjectLabel(ticket.project_id, projects)}</span>
        {ticket.archived && <span className="badge badge--alert">Archivé</span>}
      </div>

      {(ticket.linked_branch || ticket.linked_commit) && (
        <div className="mono banner-sub">
          {[ticket.linked_branch, ticket.linked_commit].filter(Boolean).join(' @ ')}
        </div>
      )}

      <select
        className="select kanban-move-select"
        aria-label={`Déplacer ${ticket.id} vers une colonne`}
        value={ticket.status}
        onChange={(event) => void onMove(ticket.id, event.target.value as TicketStatus)}
      >
        {TICKET_STATUSES.map((col) => (
          <option key={col.id} value={col.id}>
            {col.label}
          </option>
        ))}
      </select>
    </article>
  );
}
