import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Project, Ticket, TicketStatus } from '../../lib/schemas';
import { GENERAL_PROJECT_ID, GENERAL_PROJECT_LABEL } from '../../lib/tickets';
import { TicketCard } from './TicketCard';

interface KanbanColumnProps {
  status: TicketStatus;
  label: string;
  panelId: string;
  hiddenOnMobile: boolean;
  tickets: readonly Ticket[];
  projects: readonly Project[];
  allProjects: readonly Project[];
  defaultProjectId: string;
  isAdding: boolean;
  onStartAdd: () => void;
  onCancelAdd: () => void;
  onOpen: (ticketId: string) => void;
  onMoveStatus: (ticketId: string, nextStatus: TicketStatus) => Promise<void>;
  onDropOnCard: (
    draggedId: string,
    targetStatus: TicketStatus,
    targetTicketId: string,
    position: 'before' | 'after',
  ) => Promise<void>;
  onDropToColumnEnd: (draggedId: string, targetStatus: TicketStatus) => Promise<void>;
  onStepOrder: (
    ticketId: string,
    status: TicketStatus,
    direction: 'up' | 'down',
    visibleIds: readonly string[],
  ) => Promise<void>;
  onQuickAdd: (status: TicketStatus, title: string, projectId: string) => Promise<boolean>;
}

/** Colonne Kanban : cartes déplaçables/réordonnables (DnD + contrôles accessibles) et ajout rapide. */
export function KanbanColumn({
  status,
  label,
  panelId,
  hiddenOnMobile,
  tickets,
  projects,
  allProjects,
  defaultProjectId,
  isAdding,
  onStartAdd,
  onCancelAdd,
  onOpen,
  onMoveStatus,
  onDropOnCard,
  onDropToColumnEnd,
  onStepOrder,
  onQuickAdd,
}: KanbanColumnProps) {
  const [title, setTitle] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ ticketId: string; position: 'before' | 'after' } | 'end' | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const projectId = selectedProjectId ?? defaultProjectId;
  const visibleIds = tickets.map((ticket) => ticket.id);

  useEffect(() => {
    if (isAdding && !hiddenOnMobile) {
      inputRef.current?.focus();
    }
  }, [isAdding, hiddenOnMobile]);

  const submitQuickAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !projectId) return;
    setBusy(true);
    const ok = await onQuickAdd(status, title.trim(), projectId);
    setBusy(false);
    if (ok) {
      setTitle('');
      setSelectedProjectId(null);
      onCancelAdd();
    }
  };

  return (
    <section
      id={panelId}
      className={`kanban-col ${dropTarget !== null ? 'kanban-col--drop' : ''}`}
      data-mobile-hidden={hiddenOnMobile ? 'true' : 'false'}
      aria-label={`Colonne ${label}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropTarget('end');
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDropTarget(null);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDropTarget(null);
        const ticketId = event.dataTransfer.getData('text/plain');
        if (ticketId) void onDropToColumnEnd(ticketId, status);
      }}
    >
      <div className="kanban-col-head">
        <span>{label}</span>
        <span className="badge badge--neutral mono">{tickets.length}</span>
      </div>

      <div className="flex flex-col gap-2">
        {tickets.map((ticket, index) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            projects={allProjects}
            dropIndicator={
              dropTarget !== null && dropTarget !== 'end' && dropTarget.ticketId === ticket.id
                ? dropTarget.position
                : null
            }
            canMoveUp={index > 0}
            canMoveDown={index < tickets.length - 1}
            onOpen={onOpen}
            onMoveStatus={onMoveStatus}
            onStepOrder={(direction) => void onStepOrder(ticket.id, status, direction, visibleIds)}
            onCardDragOver={(position) => setDropTarget({ ticketId: ticket.id, position })}
            onCardDragEnd={() => setDropTarget(null)}
            onCardDrop={(draggedId, position) => {
              setDropTarget(null);
              if (draggedId) void onDropOnCard(draggedId, status, ticket.id, position);
            }}
          />
        ))}
        {dropTarget === 'end' && tickets.length > 0 && <div className="kanban-drop-line" aria-hidden="true" />}
      </div>

      {isAdding ? (
        <form onSubmit={submitQuickAdd} className="commit-box m-0 flex flex-col gap-2">
          <input
            ref={inputRef}
            className="input"
            aria-label={`Titre du nouveau ticket dans ${label}`}
            placeholder="Titre du ticket…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="select"
            aria-label={`Projet du nouveau ticket dans ${label}`}
            value={projectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value={GENERAL_PROJECT_ID}>{GENERAL_PROJECT_LABEL}</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-end gap-2">
            <button type="button" className="btn btn-sm" onClick={onCancelAdd}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !title.trim()}>
              Ajouter
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="ticket-add-btn" onClick={onStartAdd}>
          + Ajouter un ticket
        </button>
      )}
    </section>
  );
}
