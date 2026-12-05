import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildDefaultValidationUrl, findPortCollision, getNextFreePort } from '../../lib/portAllocator';
import { parseProjectConfigJson, validateDraft, type ProjectDraft } from '../../lib/projectDraft';
import type { ProjectType } from '../../lib/schemas';
import { Field } from '../ui/Field';
import { ConflictBanner } from './ConflictBanner';

/** Formulaire « + Projet » : champs empilés en 1 colonne (3 chemins puis 2 URLs) + import project_config.json. */
export function AddProjectForm() {
  const workspace = useWorkspace();
  const ui = useUi();
  const { setDraftActive, setDraftSnapshot } = workspace;
  const projects = workspace.data?.projectsFile.projects ?? [];
  const [draft, setDraft] = useState<ProjectDraft>(() => ({
    name: '',
    type: 'app-3-branches',
    localPath: '',
    pilotagePath: '',
    urlValidation: buildDefaultValidationUrl(projects),
    urlProd: '',
    dataPath: '',
  }));
  const [error, setError] = useState<string | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    type: `${uid}-type`,
    path: `${uid}-path`,
    pilotage: `${uid}-pilotage`,
    data: `${uid}-data`,
    url: `${uid}-url`,
    prod: `${uid}-prod`,
    cfg: `${uid}-cfg`,
  };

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

  const handleImportConfig = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const raw = await file.text();
    const parsed = parseProjectConfigJson(raw);
    if (!parsed.ok) {
      setError(parsed.message);
      setImportNote(null);
      return;
    }
    setError(null);
    setImportNote(`Champs pré-remplis depuis ${file.name}.`);
    setDraft((current) => ({
      ...current,
      ...parsed.patch,
      name: current.name.trim() ? current.name : (parsed.patch.name ?? current.name),
    }));
  };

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
        <p className="banner-sub">
          Lecture seule Git : le dépôt et les dossiers doivent déjà exister sur le poste (aucune création locale).
        </p>
        <div className="field">
          <label htmlFor={ids.cfg}>Importer .agents/project_config.json (optionnel)</label>
          <input id={ids.cfg} type="file" accept=".json,application/json" className="input" onChange={handleImportConfig} />
          <p className="banner-sub">
            Sélectionnez le fichier <span className="mono">.agents/project_config.json</span> du dossier Hub du projet pour pré-remplir automatiquement les 3 chemins et le port local.
          </p>
          {importNote && <p className="field-ok">{importNote}</p>}
        </div>
        <Field id={ids.name} label="Nom du projet">
          <input id={ids.name} className="input" value={draft.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field id={ids.type} label="Type de dépôt">
          <select id={ids.type} className="select" value={draft.type} onChange={(e) => update({ type: e.target.value as ProjectType })}>
            <option value="app-3-branches">App · 3 branches (dev / validation / master)</option>
            <option value="mono-branche">Mono-branche (master)</option>
          </select>
        </Field>
        <Field id={ids.path} label="Code (dépôt Git)" hint="Ex. D:\\Antigravity\\Mon_Site ou %USERPROFILE%\\...">
          <input id={ids.path} className="input mono" value={draft.localPath} onChange={(e) => update({ localPath: e.target.value })} />
        </Field>
        {isApp && (
          <Field id={ids.pilotage} label="Pilotage Hub (dépôt Git)" hint="Optionnel — ex. D:\\Antigravity_Hub\\Mon_Projet">
            <input id={ids.pilotage} className="input mono" value={draft.pilotagePath ?? ''} onChange={(e) => update({ pilotagePath: e.target.value })} />
          </Field>
        )}
        <Field id={ids.data} label="Données Drive" hint="Optionnel — ex. H:\\Mon Drive\\IA\\Mon_Projet\\Données">
          <input id={ids.data} className="input mono" value={draft.dataPath} onChange={(e) => update({ dataPath: e.target.value })} />
        </Field>
        {isApp && (
          <>
            <Field id={ids.url} label="URL de recette locale" hint={`Premier port libre proposé : ${getNextFreePort(projects)}`}>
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
            <Field id={ids.prod} label="URL de production" hint="Optionnel — URL publique GitHub Pages">
              <input id={ids.prod} className="input mono" value={draft.urlProd ?? ''} onChange={(e) => update({ urlProd: e.target.value })} />
            </Field>
          </>
        )}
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
