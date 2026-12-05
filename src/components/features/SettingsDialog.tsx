import { useId, useState, type FormEvent } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { parseDriveFolderId } from '../../lib/driveFolderId';
import { readStoredFolderId } from '../../lib/runtime';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';

function switchFixtureMode(enableFixture: boolean) {
  const url = new URL(window.location.href);
  if (enableFixture) {
    url.searchParams.set('fixture', '1');
  } else {
    url.searchParams.delete('fixture');
    url.searchParams.delete('stale');
    url.searchParams.delete('state');
  }
  window.location.assign(url.toString());
}

function ShortcutsReminder() {
  return (
    <div className="commit-box m-0 flex flex-col gap-1">
      <h3 className="drawer-section m-0">Raccourcis clavier</h3>
      <p className="banner-sub">
        <kbd className="kbd">Ctrl+K</kbd> Palette de commandes · <kbd className="kbd">Échap</kbd> Fermer la fenêtre ou le tiroir
      </p>
    </div>
  );
}

function DriveSettings() {
  const workspace = useWorkspace();
  const ui = useUi();
  const [folderId, setFolderId] = useState(() => readStoredFolderId() ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const inputId = useId();
  const isConnected = Boolean(workspace.auth.getToken());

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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`badge ${isConnected ? 'badge--master' : 'badge--val'}`}>
            {isConnected ? 'Google Drive : connecté' : 'Google Drive : non connecté'}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => switchFixtureMode(true)}>
            Activer le mode Démo (?fixture=1)
          </button>
        </div>
        <Field
          id={inputId}
          label="Identifiant du dossier Drive « Données »"
          hint="Collez l'identifiant du dossier Google Drive ou son URL complète (https://drive.google.com/drive/folders/...)."
        >
          <input id={inputId} className="input mono" autoComplete="off" value={folderId} onChange={(e) => setFolderId(e.target.value)} />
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
        <ShortcutsReminder />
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
  const { active, close } = useUi();
  const { isFixture } = useWorkspace();
  if (active?.type !== 'settings') return null;

  return (
    <Modal title="Paramètres" description="Connexion à Google Drive, mode Démo/Fixture et raccourcis clavier.">
      {isFixture ? (
        <div className="dialog-body">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="badge badge--link">Mode Démo / Fixture actif (?fixture=1)</span>
            <button type="button" className="btn btn-sm" onClick={() => switchFixtureMode(false)}>
              Quitter le mode Démo (Google Drive)
            </button>
          </div>
          <p className="banner-sub">
            Données simulées au 28/11/2026 18 h 15 dans localStorage, aucune connexion Google Drive requise.
          </p>
          <ShortcutsReminder />
          <div className="flex justify-end">
            <button type="button" className="btn" onClick={close}>
              Fermer
            </button>
          </div>
        </div>
      ) : (
        <DriveSettings />
      )}
    </Modal>
  );
}
