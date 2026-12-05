import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Project, Ticket, TicketPriority, TicketStatus, TicketType } from '../../lib/schemas';
import { TICKET_PRIORITY_LABELS, TICKET_STATUSES, TICKET_TYPE_LABELS } from '../../lib/tickets';

interface KanbanColumnProps {
  status: TicketStatus;
  label: string;
  panelId: string;
  hiddenOnMobile: boolean;
  tickets: readonly Ticket[];
  projects: readonly Project[];
  defaultProjectId: string;
  isAdding: boolean;
  onStartAdd: () => void;
  onCancelAdd: () => void;
  onOpen: (ticketId: string) => void;
  onMove: (ticketId: string, nextStatus: TicketStatus) => Promise<void>;
  onQuickAdd: (status: TicketStatus, title: string, projectId: string) => Promise<boolean>;
}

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

/** Colonne Kanban : cartes déplaçables (sélecteur accessible + drag HTML5) et ajout rapide en pied de colonne. */
export function KanbanColumn({
  status,
  label,
  panelId,
  hiddenOnMobile,
  tickets,
  projects,
  defaultProjectId,
  isAdding,
  onStartAdd,
  onCancelAdd,
  onOpen,
  onMove,
  onQuickAdd,
}: KanbanColumnProps) {
  const [title, setTitle] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const projectId = selectedProjectId ?? defaultProjectId;

  useEffect(() => {
    if (isAdding && !hiddenOnMobile) {
      inputRef.current?.focus();
    }
  }, [isAdding, hiddenOnMobile]);

  const projectName = (id: string) => projects.find((item) => item.id === id)?.name ?? id;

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
      className={`kanban-col ${dragOver ? 'kanban-col--drop' : ''}`}
      data-mobile-hidden={hiddenOnMobile ? 'true' : 'false'}
      aria-label={`Colonne ${label}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const ticketId = event.dataTransfer.getData('text/plain');
        if (ticketId) void onMove(ticketId, status);
      }}
    >
      <div className="kanban-col-head">
        <span>{label}</span>
        <span className="badge badge--neutral mono">{tickets.length}</span>
      </div>

      <div className="flex flex-col gap-2">
        {tickets.map((ticket) => (
          <article
            key={ticket.id}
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
              <span className="banner-sub truncate">{projectName(ticket.project_id)}</span>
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
        ))}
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
