import type { DragEvent } from 'react';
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
  dropIndicator: 'before' | 'after' | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onOpen: (ticketId: string) => void;
  onMoveStatus: (ticketId: string, nextStatus: TicketStatus) => Promise<void>;
  onStepOrder: (direction: 'up' | 'down') => void;
  onCardDragOver: (position: 'before' | 'after') => void;
  onCardDragEnd: () => void;
  onCardDrop: (draggedId: string, position: 'before' | 'after') => void;
}

function getDropPosition(event: DragEvent<HTMLElement>): 'before' | 'after' {
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
}

/** Carte ticket Kanban (drag-and-drop natif, réordonnancement clavier/mobile et sélecteur de colonne). */
export function TicketCard({
  ticket,
  projects,
  dropIndicator,
  canMoveUp,
  canMoveDown,
  onOpen,
  onMoveStatus,
  onStepOrder,
  onCardDragOver,
  onCardDragEnd,
  onCardDrop,
}: TicketCardProps) {
  const dropClass =
    dropIndicator === 'before'
      ? 'ticket-card--drop-before'
      : dropIndicator === 'after'
        ? 'ticket-card--drop-after'
        : '';

  return (
    <article
      className={`ticket-card ${dropClass}`.trim()}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', ticket.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      onDragEnd={onCardDragEnd}
      onDragOver={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        onCardDragOver(getDropPosition(event));
      }}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const draggedId = event.dataTransfer.getData('text/plain');
        onCardDrop(draggedId, getDropPosition(event));
      }}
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

      <div className="ticket-card-actions">
        <select
          className="select kanban-move-select"
          aria-label={`Déplacer ${ticket.id} vers une colonne`}
          value={ticket.status}
          onChange={(event) => void onMoveStatus(ticket.id, event.target.value as TicketStatus)}
        >
          {TICKET_STATUSES.map((col) => (
            <option key={col.id} value={col.id}>
              {col.label}
            </option>
          ))}
        </select>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            className="btn icon-btn"
            aria-label={`Monter ${ticket.id}`}
            title="Monter"
            disabled={!canMoveUp}
            onClick={() => onStepOrder('up')}
          >
            ↑
          </button>
          <button
            type="button"
            className="btn icon-btn"
            aria-label={`Descendre ${ticket.id}`}
            title="Descendre"
            disabled={!canMoveDown}
            onClick={() => onStepOrder('down')}
          >
            ↓
          </button>
        </div>
      </div>
    </article>
  );
}
