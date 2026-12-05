import { useEffect, useId, useState, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { Ticket, TicketPriority, TicketStatus, TicketType } from '../../lib/schemas';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUSES,
  TICKET_TYPE_LABELS,
  getRepoRecentCommits,
  updateTicketInList,
} from '../../lib/tickets';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { ConflictBanner } from './ConflictBanner';
import { TicketGitFields } from './TicketGitFields';

function TicketDrawerBody({ ticket }: { ticket: Ticket }) {
  const ui = useUi();
  const workspace = useWorkspace();
  const { data, now, setDraftActive, setDraftSnapshot } = workspace;
  const projects = data?.projectsFile.projects ?? [];

  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description);
  const [projectId, setProjectId] = useState(ticket.project_id);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [type, setType] = useState<TicketType>(ticket.type);
  const [linkedBranch, setLinkedBranch] = useState(ticket.linked_branch ?? '');
  const [linkedCommit, setLinkedCommit] = useState(ticket.linked_commit ?? '');
  const [archived, setArchived] = useState(ticket.archived);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const uid = useId();
  const selectedProject = projects.find((item) => item.id === projectId);
  const branchOptions = selectedProject?.branches ?? ['master'];
  const recentCommits = getRepoRecentCommits(data?.snapshot ?? null, projectId, linkedBranch || null);

  useEffect(() => {
    setDraftActive(true);
    return () => setDraftActive(false);
  }, [setDraftActive]);

  useEffect(() => {
    setDraftSnapshot(
      JSON.stringify(
        { id: ticket.id, title, description, projectId, status, priority, type, linkedBranch, linkedCommit, archived },
        null,
        2,
      ),
    );
  }, [ticket.id, title, description, projectId, status, priority, type, linkedBranch, linkedCommit, archived, setDraftSnapshot]);

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setLinkedBranch('');
    setLinkedCommit('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return setError('Le titre du ticket est obligatoire.');
    if (!data) return;

    const updated = updateTicketInList(
      data.ticketsFile.tickets,
      ticket.id,
      {
        title: title.trim(),
        description: description.trim(),
        project_id: projectId,
        status,
        priority,
        type,
        linked_branch: linkedBranch || null,
        linked_commit: linkedCommit || null,
        archived,
      },
      now.toISOString(),
    );

    setPending(true);
    setError(null);
    const result = await workspace.saveTickets(updated);
    setPending(false);
    if (result.ok) ui.close();
    else setError(result.message);
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="dialog-body">
        {workspace.conflict && <ConflictBanner />}
        <Field id={`${uid}-title`} label="Titre">
          <input id={`${uid}-title`} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field id={`${uid}-desc`} label="Description">
          <textarea
            id={`${uid}-desc`}
            className="textarea"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field id={`${uid}-project`} label="Projet">
          <select id={`${uid}-project`} className="select" value={projectId} onChange={(e) => handleProjectChange(e.target.value)}>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field id={`${uid}-status`} label="Statut">
            <select id={`${uid}-status`} className="select" value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)}>
              {TICKET_STATUSES.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id={`${uid}-type`} label="Type">
            <select id={`${uid}-type`} className="select" value={type} onChange={(e) => setType(e.target.value as TicketType)}>
              {(Object.keys(TICKET_TYPE_LABELS) as TicketType[]).map((key) => (
                <option key={key} value={key}>
                  {TICKET_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </Field>
          <Field id={`${uid}-prio`} label="Priorité">
            <select id={`${uid}-prio`} className="select" value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
              {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((key) => (
                <option key={key} value={key}>
                  {TICKET_PRIORITY_LABELS[key]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <TicketGitFields
          uid={uid}
          branchOptions={branchOptions}
          recentCommits={recentCommits}
          linkedBranch={linkedBranch}
          linkedCommit={linkedCommit}
          onBranchChange={setLinkedBranch}
          onCommitChange={setLinkedCommit}
        />

        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
          <span>Archiver ce ticket (masqué par défaut dans le Kanban)</span>
        </label>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="dialog-foot">
        <button type="button" className="btn" onClick={ui.close}>
          Annuler
        </button>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}

/** Tiroir Side-Peek d'édition de ticket (Radix Dialog) avec liaison branche/commit et défense Drive. */
export function TicketDrawer() {
  const { active } = useUi();
  const { data } = useWorkspace();
  if (active?.type !== 'ticket' || !data) return null;

  const ticket = data.ticketsFile.tickets.find((item) => item.id === active.ticketId);
  if (!ticket) return null;

  return (
    <Modal
      variant="drawer"
      title={`Ticket ${ticket.id}`}
      description="Édition détaillée du ticket et liaison à une branche et un commit du relevé Git."
    >
      <TicketDrawerBody key={ticket.id} ticket={ticket} />
    </Modal>
  );
}
