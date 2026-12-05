import { useId, useState, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { parseDriveFolderId } from '../../lib/driveFolderId';
import { readStoredFolderId } from '../../lib/runtime';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';

function DriveSettings() {
  const workspace = useWorkspace();
  const ui = useUi();
  const [folderId, setFolderId] = useState(() => readStoredFolderId() ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const inputId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseDriveFolderId(folderId);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setFolderId(parsed.folderId);
    setPending(true);
    const message = await workspace.connectDrive(parsed.folderId);
    setPending(false);
    if (message) setError(message);
    else ui.close();
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="dialog-body">
        <p className="banner-sub">
          Connexion OAuth 2.0 à Google Drive v3 (lecture de projects.json, tickets.json, gates.json et
          git_snapshot.json ; écriture limitée aux trois premiers).
        </p>
        <Field
          id={inputId}
          label="Identifiant du dossier Drive « Données »"
          hint="Collez l'identifiant du dossier Google Drive ou son URL complète (https://drive.google.com/drive/folders/...). En cas d'erreur 404, vérifiez cet identifiant."
        >
          <input
            id={inputId}
            className="input mono"
            autoComplete="off"
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
          />
        </Field>
        {!workspace.auth.isConfigured && (
          <p className="field-error" role="alert">
            VITE_GOOGLE_CLIENT_ID est absent : renseignez-le dans .env.local (local) ou en variable de dépôt (CI).
          </p>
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
        <button type="submit" className="btn btn-primary" disabled={pending || !workspace.auth.isConfigured}>
          Se connecter à Google Drive
        </button>
      </div>
    </form>
  );
}

export function SettingsDialog() {
  const { active } = useUi();
  const { isFixture } = useWorkspace();
  if (active?.type !== 'settings') return null;

  return (
    <Modal title="Paramètres" description="Connexion à Google Drive et mode de données.">
      {isFixture ? (
        <p className="dialog-body banner-sub">
          Mode Fixture actif (?fixture=1) : données simulées au 28/11/2026 18 h 15, aucune connexion Google Drive.
        </p>
      ) : (
        <DriveSettings />
      )}
    </Modal>
  );
}
