import { Link } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import type { Project, Ticket } from '../../lib/schemas';
import { TICKET_STATUSES } from '../../lib/tickets';

interface ProjectTicketsProps {
  project: Project;
  tickets: readonly Ticket[];
}

function statusLabel(status: Ticket['status']): string {
  return TICKET_STATUSES.find((item) => item.id === status)?.label ?? status;
}

/** Liste synchronisée des tickets du projet : ouvre le Side-Peek ou bascule vers le Backlog filtré. */
export function ProjectTickets({ project, tickets }: ProjectTicketsProps) {
  const ui = useUi();
  const projectTickets = tickets.filter((ticket) => !ticket.archived && ticket.project_id === project.id);

  return (
    <section className="card" aria-label="Tickets du projet">
      <div className="repo-card-head mb-3">
        <h2 className="state-title m-0">Tickets du projet</h2>
        <Link to={`/backlog?project=${project.id}`} className="btn btn-sm">
          Ouvrir dans le Backlog
        </Link>
      </div>

      {projectTickets.length === 0 ? (
        <p className="banner-sub">Aucun ticket actif pour ce projet.</p>
      ) : (
        <ul className="drawer-list flex flex-col gap-2">
          {projectTickets.map((ticket) => (
            <li key={ticket.id}>
              <button
                type="button"
                className="ticket-card"
                onClick={() => ui.open({ type: 'ticket', ticketId: ticket.id })}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="badge badge--link mono">{ticket.id}</span>
                  <span className="badge badge--neutral">{statusLabel(ticket.status)}</span>
                </div>
                <span className="text-left text-xs font-medium">{ticket.title}</span>
                {(ticket.linked_branch || ticket.linked_commit) && (
                  <span className="mono banner-sub">
                    {[ticket.linked_branch, ticket.linked_commit].filter(Boolean).join(' @ ')}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
