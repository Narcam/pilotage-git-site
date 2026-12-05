import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildDiagnosticCommands } from '../../lib/commands';
import { CommandBlock } from '../ui/CommandBlock';
import { Modal } from '../ui/Modal';

/** Diagnostic d'une alerte autosync.bat : commandes à copier, jamais exécutées par l'application. */
export function InspectDialog() {
  const { active } = useUi();
  const { data } = useWorkspace();
  if (active?.type !== 'inspect') return null;

  const project = data?.projectsFile.projects.find((item) => item.name === active.repoName);
  const alert = data?.snapshot?.autosync.alerts.find((item) => item.repo === active.repoName);

  return (
    <Modal
      title={`Diagnostic autosync — ${active.repoName}`}
      description="Commandes de diagnostic à copier dans un terminal. Lecture seule : rien n'est exécuté depuis l'application."
    >
      <div className="dialog-body">
        {alert && <p className="banner-sub">Relevé du {alert.timestamp} — {alert.level}</p>}
        {project ? (
          buildDiagnosticCommands(project.local_path).map((command) => (
            <CommandBlock key={command} command={command} label="commande de diagnostic" />
          ))
        ) : (
          <p className="banner-sub">Dépôt introuvable dans projects.json.</p>
        )}
        <p className="banner-sub">Lecture seule — aucune modification directe du dépôt Git.</p>
      </div>
    </Modal>
  );
}
