import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { buildDiagnosticCommands } from '../../lib/commands';
import { CommandBlock } from '../ui/CommandBlock';
import { Modal } from '../ui/Modal';

/** Diagnostic d'une alerte autosync.bat : extrait de log et commandes PowerShell à copier. */
export function InspectDialog() {
  const { active } = useUi();
  const { data } = useWorkspace();
  if (active?.type !== 'inspect') return null;

  const project = data?.projectsFile.projects.find((item) => item.name === active.repoName);
  const alert = data?.snapshot?.autosync.alerts.find((item) => item.repo === active.repoName);
  const recentLines = data?.snapshot?.autosync.recent_lines ?? [];

  return (
    <Modal
      title={`Diagnostic autosync — ${active.repoName}`}
      description="Commandes PowerShell de diagnostic à copier dans un terminal. Lecture seule : rien n'est exécuté depuis l'application."
    >
      <div className="dialog-body">
        {alert && <p className="banner-sub">Relevé du {alert.timestamp} — {alert.level}</p>}
        {recentLines.length > 0 && (
          <div>
            <h3 className="drawer-section">Dernières lignes sauvegarde_log.txt</h3>
            <pre className="code-block">{recentLines.slice(-5).join('\n')}</pre>
          </div>
        )}
        {project ? (
          buildDiagnosticCommands(project.local_path).map((command, idx) => (
            <CommandBlock key={command} command={command} label={`commande de diagnostic ${idx + 1}`} />
          ))
        ) : (
          <p className="banner-sub">Dépôt introuvable dans projects.json.</p>
        )}
        <p className="banner-sub">Lecture seule — aucune modification directe du dépôt Git.</p>
      </div>
    </Modal>
  );
}
