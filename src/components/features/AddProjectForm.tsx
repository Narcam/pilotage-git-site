import { useEffect, useId, useState, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildDefaultValidationUrl, findPortCollision, getNextFreePort } from '../../lib/portAllocator';
import { validateDraft, type ProjectDraft } from '../../lib/projectDraft';
import type { ProjectType } from '../../lib/schemas';
import { Field } from '../ui/Field';
import { ConflictBanner } from './ConflictBanner';

/** Formulaire « + Projet » : port libre pré-rempli, collision bloquante, brouillon protégé en cas de conflit. */
export function AddProjectForm() {
  const workspace = useWorkspace();
  const ui = useUi();
  const { setDraftActive, setDraftSnapshot } = workspace;
  const projects = workspace.data?.projectsFile.projects ?? [];
  const [draft, setDraft] = useState<ProjectDraft>(() => ({
    name: '',
    type: 'app-3-branches',
    localPath: '',
    urlValidation: buildDefaultValidationUrl(projects),
    dataPath: '',
  }));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const uid = useId();
  const ids = { name: `${uid}-name`, type: `${uid}-type`, path: `${uid}-path`, url: `${uid}-url`, data: `${uid}-data` };

  const isApp = draft.type === 'app-3-branches';
  const collision = isApp ? findPortCollision(draft.urlValidation, projects) : null;
  const update = (patch: Partial<ProjectDraft>) => setDraft((current) => ({ ...current, ...patch }));

  useEffect(() => {
    setDraftActive(true);
    return () => setDraftActive(false);
  }, [setDraftActive]);

  useEffect(() => {
    setDraftSnapshot(JSON.stringify(draft, null, 2));
  }, [draft, setDraftSnapshot]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (collision) return;
    const result = validateDraft(draft, projects);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setPending(true);
    setError(null);
    const saved = await workspace.addProject(result.project);
    setPending(false);
    if (saved.ok) ui.close();
    else setError(saved.message);
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="dialog-body">
        {workspace.conflict && <ConflictBanner />}
        <Field id={ids.name} label="Nom du projet">
          <input id={ids.name} className="input" value={draft.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field id={ids.type} label="Type de dépôt">
          <select
            id={ids.type}
            className="select"
            value={draft.type}
            onChange={(e) => update({ type: e.target.value as ProjectType })}
          >
            <option value="app-3-branches">App · 3 branches (dev / validation / master)</option>
            <option value="mono-branche">Mono-branche (master)</option>
          </select>
        </Field>
        <Field id={ids.path} label="Chemin local">
          <input
            id={ids.path}
            className="input mono"
            value={draft.localPath}
            onChange={(e) => update({ localPath: e.target.value })}
          />
        </Field>
        {isApp && (
          <Field
            id={ids.url}
            label="URL de validation locale"
            hint={`Premier port libre proposé : ${getNextFreePort(projects)}`}
          >
            <input
              id={ids.url}
              className="input mono"
              value={draft.urlValidation}
              aria-invalid={collision !== null}
              onChange={(e) => update({ urlValidation: e.target.value })}
            />
            {collision && (
              <p className="field-error" role="alert">
                Collision de port : {collision.port} est déjà utilisé par {collision.conflictingProject.name}.
              </p>
            )}
          </Field>
        )}
        <Field id={ids.data} label="Chemin des données (data_path, optionnel)">
          <input
            id={ids.data}
            className="input mono"
            value={draft.dataPath}
            onChange={(e) => update({ dataPath: e.target.value })}
          />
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
        <button type="submit" className="btn btn-primary" disabled={pending || collision !== null}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}
