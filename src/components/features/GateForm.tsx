import { useEffect, useId, useState, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { createGate } from '../../lib/gates';
import type { HumanRecette, Project, ValidatorVerdict } from '../../lib/schemas';
import { Field } from '../ui/Field';
import { ConflictBanner } from './ConflictBanner';

interface GateFormProps {
  initialProjectId?: string;
  defaultFrom: 'dev' | 'validation';
}

function getEligibleProjects(projects: readonly Project[]): Project[] {
  const apps = projects.filter((p) => !p.archived && p.type === 'app-3-branches');
  return apps.length > 0 ? apps : projects.filter((p) => !p.archived);
}

/** Formulaire de consignation d'un passage (projet figé ou sélectionnable depuis le Journal). */
export function GateForm({ initialProjectId, defaultFrom }: GateFormProps) {
  const ui = useUi();
  const workspace = useWorkspace();
  const { data, now, setDraftActive, setDraftSnapshot } = workspace;
  const eligibleProjects = getEligibleProjects(data?.projectsFile.projects ?? []);

  const [selectedProjectId, setSelectedProjectId] = useState(
    () => initialProjectId ?? eligibleProjects[0]?.id ?? '',
  );
  const projectId = initialProjectId ?? selectedProjectId;
  const repo = data?.snapshot?.repositories.find((item) => item.project_id === projectId);
  const tickets = (data?.ticketsFile.tickets ?? []).filter((t) => !t.archived && t.project_id === projectId);

  const [fromBranch, setFromBranch] = useState<'dev' | 'validation'>(defaultFrom);
  const [phase, setPhase] = useState('P3');
  const [commitHash, setCommitHash] = useState(() => repo?.branches[defaultFrom]?.head?.short_hash ?? '');
  const [tag, setTag] = useState('');
  const [verdict, setVerdict] = useState<ValidatorVerdict>('GO');
  const [recette, setRecette] = useState<HumanRecette>('EN_ATTENTE');
  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const uid = useId();
  const toBranch: 'validation' | 'master' = fromBranch === 'dev' ? 'validation' : 'master';

  useEffect(() => {
    setDraftActive(true);
    return () => setDraftActive(false);
  }, [setDraftActive]);

  useEffect(() => {
    setDraftSnapshot(
      JSON.stringify({ projectId, fromBranch, toBranch, phase, commitHash, tag, verdict, recette, selectedTickets, notes }, null, 2),
    );
  }, [projectId, fromBranch, toBranch, phase, commitHash, tag, verdict, recette, selectedTickets, notes, setDraftSnapshot]);

  const handleProjectChange = (nextProjectId: string) => {
    setSelectedProjectId(nextProjectId);
    setSelectedTickets([]);
    const nextRepo = data?.snapshot?.repositories.find((item) => item.project_id === nextProjectId);
    setCommitHash(nextRepo?.branches[fromBranch]?.head?.short_hash ?? '');
  };

  const handleTransitionChange = (nextFrom: 'dev' | 'validation') => {
    setFromBranch(nextFrom);
    const nextHead = repo?.branches[nextFrom]?.head?.short_hash;
    if (nextHead) setCommitHash(nextHead);
  };

  const toggleTicket = (id: string) => {
    setSelectedTickets((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return setError('Aucun projet Git disponible.');
    if (!phase.trim()) return setError('La phase est obligatoire (ex. P3).');
    if (!commitHash.trim()) return setError('Le hash du commit est obligatoire.');
    if (!data) return;

    const gate = createGate(
      {
        project_id: projectId,
        from_branch: fromBranch,
        to_branch: toBranch,
        phase,
        commit_hash: commitHash,
        tag: tag || null,
        validator_verdict: verdict,
        human_recette: recette,
        notes,
        linked_ticket_ids: selectedTickets,
      },
      data.gatesFile.gates,
      now.toISOString(),
    );

    setPending(true);
    setError(null);
    const result = await workspace.addGate(gate);
    setPending(false);
    if (result.ok) ui.close();
    else setError(result.message);
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="dialog-body">
        {workspace.conflict && <ConflictBanner />}
        {!initialProjectId && (
          <Field id={`${uid}-proj`} label="Projet">
            <select id={`${uid}-proj`} className="select" value={projectId} onChange={(e) => handleProjectChange(e.target.value)}>
              {eligibleProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field id={`${uid}-tr`} label="Transition de branche">
          <select id={`${uid}-tr`} className="select" value={fromBranch} onChange={(e) => handleTransitionChange(e.target.value as 'dev' | 'validation')}>
            <option value="dev">dev → validation (recette locale)</option>
            <option value="validation">validation → master (production)</option>
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id={`${uid}-phase`} label="Phase">
            <input id={`${uid}-phase`} className="input mono" value={phase} onChange={(e) => setPhase(e.target.value)} />
          </Field>
          <Field id={`${uid}-hash`} label="Commit hash">
            <input id={`${uid}-hash`} className="input mono" value={commitHash} onChange={(e) => setCommitHash(e.target.value)} />
          </Field>
        </div>
        <Field id={`${uid}-tag`} label="Tag (optionnel)">
          <input id={`${uid}-tag`} className="input mono" placeholder="ex. v0.3" value={tag} onChange={(e) => setTag(e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id={`${uid}-val`} label="Verdict @ag-web-validateur">
            <select id={`${uid}-val`} className="select" value={verdict} onChange={(e) => setVerdict(e.target.value as ValidatorVerdict)}>
              <option value="GO">GO</option>
              <option value="NO-GO">NO-GO</option>
              <option value="EN_ATTENTE">EN_ATTENTE</option>
            </select>
          </Field>
          <Field id={`${uid}-rec`} label="Recette humaine">
            <select id={`${uid}-rec`} className="select" value={recette} onChange={(e) => setRecette(e.target.value as HumanRecette)}>
              <option value="VALIDE">VALIDE</option>
              <option value="REFUSE">REFUSE</option>
              <option value="EN_ATTENTE">EN_ATTENTE</option>
            </select>
          </Field>
        </div>
        {tickets.length > 0 && (
          <fieldset className="field border-0 p-0">
            <legend className="text-xs font-medium text-[var(--text-secondary)]">Tickets liés</legend>
            <div className="flex flex-col gap-1 pt-1">
              {tickets.map((ticket) => (
                <label key={ticket.id} className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={selectedTickets.includes(ticket.id)} onChange={() => toggleTicket(ticket.id)} />
                  <span className="mono">{ticket.id}</span>
                  <span className="truncate">{ticket.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Field id={`${uid}-notes`} label="Notes">
          <textarea id={`${uid}-notes`} className="textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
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
          Enregistrer le passage
        </button>
      </div>
    </form>
  );
}
